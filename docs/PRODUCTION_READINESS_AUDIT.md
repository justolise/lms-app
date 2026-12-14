# ComPlace LMS — Production Readiness Audit

**Repository:** `justolise/lms-app`  
**Audit Date:** 2026-12-14  
**Architecture:** `apps/site` (Astro) + `apps/web` (Next.js) + `apps/api` (NestJS + Drizzle/PostgreSQL + Redis)

---

## 1. Existing Strengths
- Multi-tenant PostgreSQL schema with `ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY` across tenant-owned tables (`0002`–`0023`).
- Transaction-local tenant context via `DatabaseService.withTenant(tenantId, ...)` and session-pinned PostgreSQL advisory locks via `DatabaseService.withAdvisoryLock(...)`.
- Argon2id password hashing, AES-256-GCM encryption for sensitive identifiers/MFA secrets, and SHA-256 refresh token rotation with replay detection in `SessionService`.
- Separated three-application architecture (`complace.co.ke`, `app.complace.co.ke`, `{tenant}.complace.co.ke`, `api.complace.co.ke`) with `proxy.ts` tenant subdomain routing and `x-tenant-slug` header stripping.

## 2. Critical Findings & Remediations

| Area | Requirement ID | Initial Status | Remediation | Verification |
|---|---|---|---|---|
| Auth token handling | `AUTH-1`, `PLAT-1` | **BROKEN** (tokens in JSON + `localStorage`) | Removed `accessToken`/`refreshToken`/`tempToken` from JSON responses in `AuthController` and `PlatformAuthController`; removed all `localStorage` token storage in `apps/web` (`HttpOnly` cookies only via `/api/*` proxy) | `auth.controller.spec.ts`, `platform-auth.service.spec.ts`, `tsc --noEmit` |
| CSRF protection | `AUTH-5` | **PARTIAL** (missing `Origin` + `Referer` allowed) | Updated `isCsrfOriginValid` in `origin-policy.ts` to reject cookie-authenticated mutating requests (`POST`/`PUT`/`PATCH`/`DELETE`) when both `Origin` and `Referer` are absent | `origin-policy.spec.ts` |
| P0 Tenant Subdomain & Auth Isolation | `AUTH-2`, `PLAT-3` | **BROKEN** (`greenpark` unregistered subdomain allowed login into `akonya-library`) | Enforced fail-closed tenant verification (`404`/`503`) in `apps/web/proxy.ts`, hostname-to-path mismatch rejection in `tenant-routing.ts`, `WorkspaceShell` mismatch blocking, server-side `Origin`/`Referer`/`x-forwarded-host` tenant binding in `AuthController.login`, and `tenants.status = 'ACTIVE'` check in `SessionService.isSessionActive` | `auth.controller.spec.ts`, `tenant-routing.test.ts` |
| Role-Aware Navigation & UI | `AUTH-2` | **PARTIAL** (mobile nav/drawer exposed staff routes to patrons) | Gated `MobileBottomNav`, `MoreMenuDrawer`, `Sidebar`, and `/guardian` by role/permissions | `biome check .`, `tsc --noEmit`, `next build` |
| M-Pesa callback security | `FIN-2` | **BROKEN** (unauthenticated callback + no `Amount` check) | Added `MPESA_CALLBACK_SECRET` timing-safe token check in `PaymentsController`/`PaymentsService` and strict `Amount` verification against `payment.amountMinorUnits` | `payments.service.spec.ts` |
| Fault Isolation | `INFRA-1` | **PARTIAL** | Added `(workspace)/error.tsx`, `(platform)/error.tsx`, and `<WidgetErrorBoundary>` around dashboard widgets | `next build` |
| PostgreSQL RLS & concurrency | `AUTH-2`, `CIR-1` | **PARTIAL** (not run in CI) | Added `db-integration` job (`postgres:16` + Drizzle migrations + `test:integration`) to `.github/workflows/ci.yml` | Verified in GitHub Actions CI |
| Browser E2E | `PUB-CAT`, `CIR-1` | **MISSING** | Automated Playwright browser suite against staging/preview | Pending staging Playwright run |

## 3. Render Free Plan Operational Notes
- `complace-api` on Render Free sleeps after 15 minutes of inactivity (causing cold-start latency on the first request after idle).
- `complace-redis` on Render Free (25 MB, `persistenceMode: off`) is used for ephemeral rate-limit/cache state; durable notification outbox records remain in PostgreSQL (`notification_outbox` / `notification_attempts`).
- Background worker (`node dist/worker`) is not provisioned as a separate paid `type: worker` service on Render Free; upgrade to a dedicated Background Worker when moving beyond MVP.
