import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  ExecutionContext,
  HttpException,
  Injectable,
  createParamDecorator,
  SetMetadata,
} from "@nestjs/common";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, Reflector } from "@nestjs/core";
import { CallHandler, CanActivate, ExecutionContext as RxContext, NestInterceptor } from "@nestjs/common";
import { map, Observable } from "rxjs";
import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import { DatabaseService } from "./database.service";
import { verifyAccessToken } from "./security";

export const IS_PUBLIC = "appguard:is-public";
export const Public = () => SetMetadata(IS_PUBLIC, true);

export interface AuthenticatedRequest extends Request {
  id: string;
  user?: { id: string; sessionId: string; email: string; name: string };
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().user!,
);

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly database: DatabaseService,
  ) {}

  async canActivate(context: RxContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const match = typeof authorization === "string" && /^Bearer ([^\s]+)$/.exec(authorization);
    const secret = process.env.AUTH_SECRET;
    if (!match || !secret || secret.length < 32) {
      throw new HttpException(
        { code: "AUTHENTICATION_REQUIRED", message: "Authentication is required." },
        401,
      );
    }
    const token = verifyAccessToken(match[1], secret);
    if (!token) {
      throw new HttpException(
        { code: "AUTHENTICATION_REQUIRED", message: "Authentication is required." },
        401,
      );
    }
    const session = await this.database.session.findFirst({
      where: {
        id: token.sessionId,
        userId: token.userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { status: "ACTIVE" },
      },
      select: { id: true, user: { select: { id: true, email: true, name: true } } },
    });
    if (!session) {
      throw new HttpException(
        { code: "SESSION_EXPIRED", message: "The session is no longer valid." },
        401,
      );
    }
    request.user = { ...session.user, sessionId: session.id };
    return true;
  }
}

@Injectable()
export class ResponseEnvelopeInterceptor implements NestInterceptor {
  intercept(context: RxContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const response = context.switchToHttp().getResponse<Response>();
    if (!request.id) request.id = randomUUID();
    response.setHeader("X-Request-Id", request.id);
    return next.handle().pipe(
      map((result: unknown) => {
        if (response.statusCode === 204) return undefined;
        const clean = sanitize(result);
        if (
          clean &&
          typeof clean === "object" &&
          "__page" in clean &&
          "data" in clean &&
          "pagination" in clean
        ) {
          const page = clean as { data: unknown; pagination: unknown };
          return { data: page.data, pagination: page.pagination, meta: { requestId: request.id } };
        }
        return { data: clean, meta: { requestId: request.id } };
      }),
    );
  }
}

function sanitize(value: unknown): unknown {
  if (typeof value === "bigint") return value.toString();
  if (Array.isArray(value)) return value.map(sanitize);
  if (value && typeof value === "object" && !(value instanceof Date) && !Buffer.isBuffer(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, sanitize(child)]),
    );
  }
  return value;
}

@Catch()
export class SafeExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<AuthenticatedRequest>();
    const status = exception instanceof HttpException ? exception.getStatus() : 500;
    const payload =
      exception instanceof HttpException ? exception.getResponse() : undefined;
    const body =
      payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
    const validation = Array.isArray(body.message) ? body.message : undefined;
    const code =
      typeof body.code === "string"
        ? body.code
        : status === 400 || status === 422
          ? "VALIDATION_ERROR"
          : status === 401
            ? "AUTHENTICATION_REQUIRED"
            : status === 403
              ? "PERMISSION_DENIED"
              : status === 404
                ? "RESOURCE_NOT_FOUND"
                : status === 409
                  ? "CONFLICT"
                  : "INTERNAL_ERROR";
    const message =
      status >= 500
        ? "An unexpected error occurred."
        : validation
          ? "The request is invalid."
          : typeof body.message === "string"
            ? body.message
            : "The request could not be completed.";
    response.status(status).json({
      error: {
        code,
        message,
        requestId: request.id ?? randomUUID(),
        ...(validation ? { details: validation } : {}),
      },
    });
  }
}

export const appProviders = [
  { provide: APP_GUARD, useClass: AccessTokenGuard },
  { provide: APP_INTERCEPTOR, useClass: ResponseEnvelopeInterceptor },
  { provide: APP_FILTER, useClass: SafeExceptionFilter },
];
