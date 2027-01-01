"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.appProviders = exports.SafeExceptionFilter = exports.ResponseEnvelopeInterceptor = exports.AccessTokenGuard = exports.CurrentUser = exports.Public = exports.IS_PUBLIC = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const rxjs_1 = require("rxjs");
const node_crypto_1 = require("node:crypto");
const database_service_1 = require("./database.service");
const security_1 = require("./security");
exports.IS_PUBLIC = "appguard:is-public";
const Public = () => (0, common_1.SetMetadata)(exports.IS_PUBLIC, true);
exports.Public = Public;
exports.CurrentUser = (0, common_1.createParamDecorator)((_data, context) => context.switchToHttp().getRequest().user);
let AccessTokenGuard = class AccessTokenGuard {
    reflector;
    database;
    constructor(reflector, database) {
        this.reflector = reflector;
        this.database = database;
    }
    async canActivate(context) {
        const isPublic = this.reflector.getAllAndOverride(exports.IS_PUBLIC, [
            context.getHandler(),
            context.getClass(),
        ]);
        if (isPublic)
            return true;
        const request = context.switchToHttp().getRequest();
        const authorization = request.headers.authorization;
        const match = typeof authorization === "string" && /^Bearer ([^\s]+)$/.exec(authorization);
        const secret = process.env.AUTH_SECRET;
        if (!match || !secret || secret.length < 32) {
            throw new common_1.HttpException({ code: "AUTHENTICATION_REQUIRED", message: "Authentication is required." }, 401);
        }
        const token = (0, security_1.verifyAccessToken)(match[1], secret);
        if (!token) {
            throw new common_1.HttpException({ code: "AUTHENTICATION_REQUIRED", message: "Authentication is required." }, 401);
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
            throw new common_1.HttpException({ code: "SESSION_EXPIRED", message: "The session is no longer valid." }, 401);
        }
        request.user = { ...session.user, sessionId: session.id };
        return true;
    }
};
exports.AccessTokenGuard = AccessTokenGuard;
exports.AccessTokenGuard = AccessTokenGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector,
        database_service_1.DatabaseService])
], AccessTokenGuard);
let ResponseEnvelopeInterceptor = class ResponseEnvelopeInterceptor {
    intercept(context, next) {
        const request = context.switchToHttp().getRequest();
        const response = context.switchToHttp().getResponse();
        if (!request.id)
            request.id = (0, node_crypto_1.randomUUID)();
        response.setHeader("X-Request-Id", request.id);
        return next.handle().pipe((0, rxjs_1.map)((result) => {
            if (response.statusCode === 204)
                return undefined;
            const clean = sanitize(result);
            if (clean &&
                typeof clean === "object" &&
                "__page" in clean &&
                "data" in clean &&
                "pagination" in clean) {
                const page = clean;
                return { data: page.data, pagination: page.pagination, meta: { requestId: request.id } };
            }
            return { data: clean, meta: { requestId: request.id } };
        }));
    }
};
exports.ResponseEnvelopeInterceptor = ResponseEnvelopeInterceptor;
exports.ResponseEnvelopeInterceptor = ResponseEnvelopeInterceptor = __decorate([
    (0, common_1.Injectable)()
], ResponseEnvelopeInterceptor);
function sanitize(value) {
    if (typeof value === "bigint")
        return value.toString();
    if (Array.isArray(value))
        return value.map(sanitize);
    if (value && typeof value === "object" && !(value instanceof Date) && !Buffer.isBuffer(value)) {
        return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, sanitize(child)]));
    }
    return value;
}
let SafeExceptionFilter = class SafeExceptionFilter {
    catch(exception, host) {
        const context = host.switchToHttp();
        const response = context.getResponse();
        const request = context.getRequest();
        const status = exception instanceof common_1.HttpException ? exception.getStatus() : 500;
        const payload = exception instanceof common_1.HttpException ? exception.getResponse() : undefined;
        const body = payload && typeof payload === "object" ? payload : {};
        const validation = Array.isArray(body.message) ? body.message : undefined;
        const code = typeof body.code === "string"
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
        const message = status >= 500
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
                requestId: request.id ?? (0, node_crypto_1.randomUUID)(),
                ...(validation ? { details: validation } : {}),
            },
        });
    }
};
exports.SafeExceptionFilter = SafeExceptionFilter;
exports.SafeExceptionFilter = SafeExceptionFilter = __decorate([
    (0, common_1.Catch)()
], SafeExceptionFilter);
exports.appProviders = [
    { provide: core_1.APP_GUARD, useClass: AccessTokenGuard },
    { provide: core_1.APP_INTERCEPTOR, useClass: ResponseEnvelopeInterceptor },
    { provide: core_1.APP_FILTER, useClass: SafeExceptionFilter },
];
