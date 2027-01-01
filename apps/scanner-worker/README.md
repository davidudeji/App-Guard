# AppGuard scanner worker

This process runs separately from the public API. It claims queued scans through the private worker API, downloads the accepted APK, verifies its SHA-256 and size, and submits normalized MobSF findings.

## Local setup

1. Start PostgreSQL and apply the database migrations.
2. Start the API with `DATABASE_URL`, `AUTH_SECRET`, and `WORKER_TOKEN` set.
3. Configure the worker with:
   - `APPGUARD_API_URL`, such as `http://127.0.0.1:4000/api/v1`
   - The same worker-only `WORKER_TOKEN` used by the API
   - `MOBSF_API_URL` and `MOBSF_API_KEY`
   - Optional `WORKER_POLL_MS` and `SCANNER_WORKER_VERSION`
4. Start the worker with `npm run scanner-worker:dev`; use `npm run scanner-worker:start` for compiled output.

The worker token must be a random secret of at least 32 characters. Do not reuse the API signing secret or expose the worker token to the browser.

## Current boundaries

- MobSF is the only accepted scan engine. Other engine integrations are not enabled.
- The worker uses an API polling/claim endpoint; a Redis/BullMQ outbox dispatcher is not yet implemented.
- A claimed job does not yet have a renewable lease or automatic recovery after a worker process is killed.
- MobSF must be deployed separately with network access restricted to the scanner worker.
- The worker and MobSF must run in an isolated environment with resource and network limits before production use.
