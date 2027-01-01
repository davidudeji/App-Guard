import dotenv from "dotenv";
import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import helmet from "helmet";
import { json } from "express";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { AppModule } from "./app.module";

dotenv.config({ path: resolve(__dirname, "../../../.env") });

async function bootstrap(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required; configure PostgreSQL before starting the API.");
  }
  if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) {
    throw new Error("AUTH_SECRET must contain at least 32 characters.");
  }

  const app = await NestFactory.create(AppModule, { bodyParser: false });
  app.use(json({ limit: "10mb", type: "application/json" }));
  app.setGlobalPrefix("api/v1");
  app.use(helmet());
  app.enableCors({
    origin: (process.env.CORS_ORIGINS ?? "")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
    methods: ["GET", "POST", "PATCH", "DELETE", "PUT", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type", "Idempotency-Key", "X-Request-Id"],
    credentials: false,
  });
  app.use((request: { headers: Record<string, string | string[] | undefined>; id?: string; method: string; url: string; on: (event: string, cb: () => void) => void }, response: { setHeader: (name: string, value: string) => void }, next: () => void) => {
    const supplied = request.headers["x-request-id"];
    request.id =
      typeof supplied === "string" && /^[A-Za-z0-9._-]{1,80}$/.test(supplied)
        ? supplied
        : randomUUID();
    response.setHeader("X-Request-Id", request.id);
    next();
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
      errorHttpStatusCode: 400,
    }),
  );

  if (process.env.NODE_ENV !== "production") {
    const swagger = new DocumentBuilder()
      .setTitle("AppGuard API")
      .setDescription("Tenant-scoped AppGuard REST API. Authentication uses short-lived bearer tokens.")
      .setVersion("1.0")
      .addBearerAuth()
      .build();
    SwaggerModule.setup("docs", app, SwaggerModule.createDocument(app, swagger), { useGlobalPrefix: true });
  }
  await app.listen(Number(process.env.API_PORT ?? 4000), process.env.API_HOST ?? "0.0.0.0");
}

void bootstrap();
