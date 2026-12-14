# ComPlace Production Operations Runbook

## 1. Deployment Topology
- **Public Website (`apps/site`):** Vercel (`complace.co.ke`) — static Astro build (`PUBLIC_SITE_URL`, `PUBLIC_APP_URL`, `PUBLIC_API_URL`).
- **Central & Tenant App (`apps/web`):** Vercel (`app.complace.co.ke` + `*.complace.co.ke`) — single Next.js deployment (`ROOT_DOMAIN=complace.co.ke`, `NEXT_PUBLIC_ROOT_DOMAIN=complace.co.ke`, `API_URL`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`).
- **Backend API & Cache (`apps/api`):** Render (`api.complace.co.ke`) — NestJS Docker container + Render Key Value (`complace-redis`).
- **Database:** Neon PostgreSQL (`DATABASE_URL` pooled least-privileged `lms_app` role; `MIGRATION_DATABASE_URL` `lms_migrator` role).

## 2. Database Backups & Restore Procedure (Neon)
- **Backups:** Neon automated point-in-time recovery (PITR) / daily snapshots (retention per Neon plan).
- **Safe Restore Verification:**
  1. Create a new Neon branch from the target restore timestamp in the Neon Console (never overwrite `main` production branch directly).
  2. Point a staging `DATABASE_URL` to the restored branch and run `pnpm --filter @lms/api test:integration` and `GET /health/ready`.
  3. Verify row counts on `tenants`, `users`, `loans`, `fine_entries`, and `payments`.

## 3. M-Pesa Payment Reconciliation
- All STK Push requests include `CallBackURL` with `?token=$MPESA_CALLBACK_SECRET`.
- Every callback is logged to `payment_events` and verified against `payment.amountMinorUnits` before inserting a `PAYMENT` entry in `fine_entries`.
- For stuck `PENDING` M-Pesa payments (callback missed/delayed), query Daraja Transaction Status API using `mpesa_checkout_request_id` and reconcile before manually marking `COMPLETED` or `FAILED`.

## 4. Health Checks (`/health/live` vs `/health/ready`) & Render Free Plan
- **`GET /health/live` (`200 OK`):** Liveness probe confirming the NestJS process and Node.js event loop are running (`status`, `uptime`, `timestamp`). Used by Render's `healthCheckPath`.
- **`GET /health/ready` (`200 OK` / `503 Service Unavailable`):** Readiness probe verifying live PostgreSQL (`SELECT 1`) and Redis (`PING`) connectivity before accepting full traffic.
- **Render Free Plan MVP Strategy:**
  - `complace-api` sleeps after 15 minutes of inactivity (causing a cold start on the first request after idle).
  - `complace-redis` (25 MB, `persistenceMode: off`) holds ephemeral rate-limit/cache state; durable notification jobs remain persisted in PostgreSQL `notification_outbox` / `notification_attempts` with exponential backoff retries.

## 5. Incident & Rollback Procedure
1. **API / Worker Incident:** Roll back to the previous healthy Render deploy in Render Dashboard (`Deploys -> Rollback`), and inspect structured JSON logs by `correlationId`.
2. **Frontend Incident:** Promote the previous known-good Vercel deployment in Vercel Dashboard (`Deployments -> Instant Rollback`).
3. **Database Migration:** Migrations are forward-only (`apps/api/drizzle/`); if a release fails, roll back application code first (maintaining backward-compatible schemas) rather than dropping production columns/tables.
