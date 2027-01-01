"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
require("reflect-metadata");
const node_crypto_1 = require("node:crypto");
const node_path_1 = require("node:path");
const core_1 = require("@nestjs/core");
const common_1 = require("@nestjs/common");
const helmet_1 = __importDefault(require("helmet"));
const express_1 = require("express");
const swagger_1 = require("@nestjs/swagger");
const app_module_1 = require("./app.module");
dotenv_1.default.config({ path: (0, node_path_1.resolve)(__dirname, "../../../.env") });
async function bootstrap() {
    if (!process.env.DATABASE_URL) {
        throw new Error("DATABASE_URL is required; configure PostgreSQL before starting the API.");
    }
    if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) {
        throw new Error("AUTH_SECRET must contain at least 32 characters.");
    }
    const app = await core_1.NestFactory.create(app_module_1.AppModule, { bodyParser: false });
    app.use((0, express_1.json)({ limit: "10mb", type: "application/json" }));
    app.setGlobalPrefix("api/v1");
    app.use((0, helmet_1.default)());
    app.enableCors({
        origin: (process.env.CORS_ORIGINS ?? "")
            .split(",")
            .map((origin) => origin.trim())
            .filter(Boolean),
        methods: ["GET", "POST", "PATCH", "DELETE", "PUT", "OPTIONS"],
        allowedHeaders: ["Authorization", "Content-Type", "Idempotency-Key", "X-Request-Id"],
        credentials: false,
    });
    app.use((request, response, next) => {
        const supplied = request.headers["x-request-id"];
        request.id =
            typeof supplied === "string" && /^[A-Za-z0-9._-]{1,80}$/.test(supplied)
                ? supplied
                : (0, node_crypto_1.randomUUID)();
        response.setHeader("X-Request-Id", request.id);
        next();
    });
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: false },
        errorHttpStatusCode: 400,
    }));
    if (process.env.NODE_ENV !== "production") {
        const swagger = new swagger_1.DocumentBuilder()
            .setTitle("AppGuard API")
            .setDescription("Tenant-scoped AppGuard REST API. Authentication uses short-lived bearer tokens.")
            .setVersion("1.0")
            .addBearerAuth()
            .build();
        swagger_1.SwaggerModule.setup("docs", app, swagger_1.SwaggerModule.createDocument(app, swagger), { useGlobalPrefix: true });
    }
    await app.listen(Number(process.env.API_PORT ?? 4000), process.env.API_HOST ?? "0.0.0.0");
}
void bootstrap();
