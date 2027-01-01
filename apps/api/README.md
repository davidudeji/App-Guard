# AppGuard API

NestJS REST API for Phase 2, served under `/api/v1`. The API uses PostgreSQL through Prisma, short-lived HMAC bearer tokens backed by revocable database sessions, role-checked workspace membership, private local artifact storage, and a transactional outbox for scan/report dispatch.

## Local setup

1. Copy `.env.example` to `.env` and replace `AUTH_SECRET` with a random value of at least 32 characters.
2. Start local PostgreSQL and Mailpit: `docker compose up -d postgres mailpit`.
3. Apply the baseline migration: `npm run db:migrate`.
4. Build and start the API: `npm run api:build`, then `npm run api:dev`.
5. Open the OpenAPI UI at `http://localhost:4000/api/v1/api/docs` (Swagger path may be mounted under the global API prefix).

Node.js 20+ is required. `UPLOAD_DIR` must be private, writable local storage; the API creates files with owner-only permissions. Do not mount this directory into a public web server.

## Worker and delivery boundaries

APK intake validates file size, server-calculated SHA-256, ZIP safety limits, and the required Android manifest entry. It does not extract/install APKs or run a scanner. Scans and reports are durably queued in `outbox_events`; until a separately isolated worker is deployed and configured with `WORKER_TOKEN`, scans remain queued and reports remain unavailable. The private worker callbacks are `/api/v1/internal/v1/scans/:id/stage`, `/api/v1/internal/v1/scans/:id/results`, and `/api/v1/internal/v1/reports/:id/complete`. Restrict these routes to a private network and never give worker credentials to clients.

Password-reset and invitation tokens are single-use, hashed at rest, and delivered only through the configured SMTP relay. The local Mailpit UI is available at `http://localhost:8025`. Set `SMTP_HOST`, `SMTP_PORT`, and `SMTP_FROM`; configure TLS and credentials for production. No reset/invitation token is returned in API responses.

## Commands

- `npm run db:generate` — generate Prisma Client.
- `npm run db:migrate` — apply committed migrations.
- `npm run api:build` — compile the database package and API.
- `npm run api:test` — focused authorization, isolation, state, token, and DTO tests.
- `npm run build:all` — frontend plus API production builds.

The API uses bearer tokens, not browser cookies; CORS origins are explicitly configured through `CORS_ORIGINS`. Workspace IDs never substitute for membership checks. All collection endpoints are page-limited to 100 results.
