# AppGuard

AppGuard is an Android application security workflow. The current implementation includes a Next.js web app, a NestJS API, a PostgreSQL/Prisma database package, and an isolated MobSF scanner-worker process.

## Local development

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and replace `AUTH_SECRET` with a random value of at least 32 characters.
3. Start local PostgreSQL and Mailpit with `docker compose up -d postgres mailpit`.
4. Apply database migrations with `npm run db:migrate`.
5. Start the API and web app together with `npm run dev:all`. Alternatively, run `npm run api:dev` and `npm run dev` in separate terminals.

The web app is available at `http://localhost:3000`; the API and Swagger UI are available at `http://localhost:4000/api/v1` and `http://localhost:4000/api/v1/docs`.

## Scanner worker

Configure the separate worker and MobSF service using [apps/scanner-worker/README.md](./apps/scanner-worker/README.md). Scans remain queued until a worker is running. The worker currently claims scans by polling the API; reliable Redis/BullMQ dispatch and recovery leases are not yet implemented.

## Local development admin

The API seeds an owner account and local workspace only when `NODE_ENV` is not `production` and `ENABLE_DEV_ADMIN=true`.

Local credentials:

- Email: `admin@appguard.local`
- Password: `Dev-Admin-2027!`
- Workspace slug: `local-admin`

These credentials are for local development only. Do not enable development seeding or reuse this password outside isolated development environments.

## Validation

- `npm run build` — build the web application.
- `npm run api:build` — build the database package and API.
- `npm run api:test` — run focused API tests.
- `npm run scanner-worker:build` — type-check and build the scanner worker.
- `npm run build:all` — build all three applications.
