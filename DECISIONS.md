# LMS Architecture and Product Decisions

This file records product-owner-approved decisions and material technical decisions. A proposed implementation detail is not an approved requirement. Changes to scope, stack, schema or approved business rules require product-owner approval.

## Approved product scope

- Build v1.0 MVP only (release theme: Core Circulation).
- Do not begin later releases until the v1.0 pilot has been completed and feedback reviewed.
- The first pilot targets a school library.
- AUTH-4 supports manual/single-member account creation only. CSV bulk import is deferred.
- No public self-registration; accounts are provisioned by authorised staff.
- CIR-9 and FIN-3 remain P1 unless the product owner explicitly changes their priority.
- Offline checkout/return transactions are not part of v1.0. Preserve architectural readiness only.

## Approved application architecture

- Use a pnpm workspaces monorepo.
- `apps/web`: Next.js App Router, React and Tailwind CSS.
- `apps/api`: NestJS TypeScript REST API.
- `packages/shared`: shared types and utilities.
- PostgreSQL with Drizzle ORM and SQL migrations.
- Redis is the local supporting service. BullMQ/background-job integration is planned but is not present in the inspected API package dependencies.
- PostgreSQL full-text search is the intended search approach; catalogue/search implementation remains pending.
- Use Docker Compose for local supporting services. Current `compose.yaml` starts Redis only; PostgreSQL is provisioned separately.

## Approved library subdomain and hostname alias decision

- Each library has at most one platform-managed hostname under `complace.co.ke`. The default remains `<tenant-slug>.complace.co.ke`, but the Platform Super Admin may register a validated alias selected for that tenant.
- A hostname alias does not change the canonical `tenants.slug`. For example, `akonya.complace.co.ke` resolves to the existing canonical tenant slug `akonya-library`.
- Registration accepts an explicit hostname, normalizes it to lowercase, and validates that it is exactly one subdomain label under the configured tenant root domain. Invalid labels and reserved platform labels are rejected. The hostname must be unique, and the tenant must be ACTIVE.
- Domain registration begins in `PENDING_DNS`; it becomes `ACTIVE` only after an operator has manually verified DNS and HTTPS and a Platform Super Admin activates it through the MFA-protected platform endpoint.
- DNS remains authoritative in Cloudflare. The hostname is added manually to the existing Vercel project, and the exact DNS target supplied by Vercel is used; no target is hardcoded.
- The platform domain registry is global routing metadata, not tenant member data. Tenant membership, access-token tenant claims, and PostgreSQL RLS remain the authorization boundary.
- Public routing resolves the exact incoming hostname through the active domain registry, then rewrites requests using the tenant's canonical slug. Authentication resolves the same hostname and binds the session to the resolved tenant ID.
- Unknown, disabled, pending, or suspended-tenant hostnames fail closed. Existing `/libraries/:slug` routes remain supported.
- Domain records are disabled rather than deleted so lifecycle changes remain auditable.
- This is an explicitly approved additional capability; no new requirement ID is inferred. The alias selection for Akonya Library (`akonya.complace.co.ke`) was approved on 14 December 2026.

## Database and tenant isolation decisions

- Use UUID primary keys.
- Include `tenant_id` on every tenant-owned table from the beginning.
- The `tenants` table is the root tenant registry and does not itself require `tenant_id`.
- Use PostgreSQL Row-Level Security for tenant-owned tables.
- Tenant context must be set transaction-locally within the database transaction.
- Missing tenant context must fail closed.
- PostgreSQL 18.6 was approved for the existing local development database; production compatibility and hosting remain to be confirmed.
- Migration ownership is separate from runtime application access.
- Runtime audit records are append-only for the application role.

## Authentication and identity decisions

- Hash passwords with Argon2id.
- Password policy enforces a minimum of 8 characters (`@MinLength(8)`). On first login (`mustChangePassword: true`), `currentPassword` is optional to eliminate patron friction when activating accounts provisioned with complex server-generated temporary passwords; subsequent regular password changes strictly require verifying `currentPassword`.
- Use short-lived access tokens.
- Store refresh-token hashes, not plaintext refresh tokens.
- Enforce role-based permissions on the API.
- Login accepts email or phone plus password.
- Email and phone are unique within a tenant, not globally.
- Identity discovery can find accounts across libraries without requiring users to enter a library code.
- If multiple library memberships match, verify credentials before presenting library selection; use a short-lived selection token.
- Normalize email before hashing; validate and normalize phone numbers to E.164, using Kenya (`KE`) as the default region.
- Global identity lookup uses HMAC-SHA-256; raw email addresses and phone numbers are not stored in the global lookup table.
- A dedicated NOLOGIN database role, `lms_identity_owner`, owns restricted identity functions. The runtime role uses approved functions rather than direct lookup-table access.
- Persisted tenant roles are ADMIN, LIBRARIAN, TEACHER, MEMBER and PARENT.
- GUEST is anonymous: it has no user account, authenticated session or JWT. Public catalogue search and availability do not require authentication.
- Access tokens are issued and accepted only for the five persisted tenant roles.
- Authentication users and member-specific data are separate.
- `member_profiles` has a one-to-one relationship with `users`.
- A member may have at most one identification document recorded.
- Supported identification document types: NATIONAL_ID, ALIEN_ID, PASSPORT and OTHER.
- Identification document value has an encrypted-value field and a separate lookup hash.
- Admission number remains a separate optional field.
- Member profiles include optional group, photo and membership expiry fields.

## Approved permissions and privacy decisions

- Search catalogue and availability are public to all roles, including guests.
- Catalogue/copy management and circulation desk operations are restricted to ADMIN/LIBRARIAN.
- Teacher and MEMBER borrowing history is self-only.
- Parents have no access to a child's borrowing history in v1.0; parent-child linking is deferred to AUTH-7 (v4.0).
- Teachers and members cannot renew loans. ADMIN/LIBRARIAN can renew.
- Only ADMIN/LIBRARIAN can override checkout blocks, with a mandatory reason and audit record.
- ADMIN/LIBRARIAN can waive fines of any amount with a reason; waivers are audited.
- Only ADMIN changes user roles.
- Library profile and policy settings are ADMIN-only.
- Dashboard access is ADMIN/LIBRARIAN.
- Audit-sensitive operations include waivers, deletions, role changes and checkout overrides.

## Approved public catalogue and membership enquiry decisions

- Each library operates its own isolated public catalogue identified by URL slug (`/libraries/:slug/catalogue`).
- Anonymous public catalogue access does not require registration, login, or guest JWT credentials.
- Public catalogue search supports title, author, ISBN full-text search, item format filtering, and server-side pagination (`page`, `limit`, `totalPages`).
- Public availability status follows strict two-label logic: `Available` (at least 1 circulating copy available) or `On loan` (circulating copies exist, none available).
- If no circulating copies exist, or if all copies are lost, damaged, withdrawn, or in repair, the availability label is hidden completely (`null`).
- Public responses strictly exclude copy barcodes, copy internal IDs, borrower/member names, borrowing histories, and staff-only notes.
- Membership enquiries are tenant-scoped via URL slug (`/libraries/:slug/request-membership`), stored with initial status `PENDING`, and rate-limited.
- Enquiry submission does not automatically create member accounts or credentials; account creation remains a manual, authorized staff desk action.
- Resilient email confirmation acknowledges receipt without promising approval; email transport failures do not abort enquiry persistence.
- Staff enquiry review queue is restricted to `ADMIN` and `LIBRARIAN` within the enquiry's tenant, with direct handoff to the existing `CreateMemberModal`.

## Approved business-rule decisions

- Timezone: `Africa/Nairobi`; timestamps stored in UTC.
- Loan due date: checkout date plus policy loan days; due at the end of the local due date. Overdue starts at 00:00 the following local day.
- `membership_expires_at = NULL` means no expiry. A date earlier than the current Africa/Nairobi calendar date is expired.
- CIR-5 checkout blocks for suspended/archived status, expired membership and fine balance above the configured threshold. ADMIN/LIBRARIAN may override these member-status, membership-expiry and fine-threshold blocks with a mandatory reason and audit record. Copy status and max-item limit blocks are not overridable.
- Missing loan policy blocks checkout; do not silently apply a default.
- Checkout and return use idempotency protection.
- Fine default: KES 10 per overdue calendar day. The rate is a database-backed library setting editable by authorised staff through the application. Existing fines retain the amount calculated when issued.
- Fine days count whole Africa/Nairobi calendar days after due date, less configured grace days; weekends and closed days count. Apply configured cap.
- Fine ledger is append-only; charges, payments and waivers are separate entries. Partial payments are allowed. Waivers require a reason and audit record.
- Fine charges are posted at return or when an item is marked lost, not by a nightly accrual job.
- Holds are FIFO by creation time. A member may have one active hold per title and cannot hold a title they currently have on loan.
- A hold is allowed only when no copy is available.
- Hold-ready expiry default: 72 hours, configurable.
- Due-soon notification target: two days before due. Overdue notifications start the next day and repeat every seven days.
- SMS quiet hours: 20:00–07:00 Africa/Nairobi; queue messages during quiet hours.
- Notification events must be deduplicated and delivery status recorded.
- Notification content must not expose unnecessary borrowing details.

## Deferred scope

- CSV bulk import: v1.5.
- Parent-child account linking: AUTH-7, v4.0.
- Member card printing: v1.5.
- Multi-branch support: not part of v1.0.
- Platform Super Admin functions are separate from tenant roles and are not being added to the v1.0 tenant role enum.
- Full offline checkout/return and synchronization: later release, not v1.0.
- Parent/guardian notifications and parent borrowing-history access: deferred.
- Membership renewal workflow: deferred; v1.0 includes the expiry field and CIR-5 enforcement only.
- Standalone audit-log viewing UI: deferred; required security audit events remain in v1.0.
- Fine payment receipts: P1 (FIN-3).

## Implementation record — foundation slices

The following records describe completed foundation work, not completed functional LMS requirements.

### Slice 1 — Tenant/member identity schema

- Added tenant registry, tenant-scoped users/roles, groups, member types, member profiles and member identification document fields.
- Migration: `0000_slice_1_tenant_member_identity.sql`.

### Slice 2 — Authentication security schema

- Added tenant-scoped `sessions` and `otp_codes` tables.
- Session records support refresh-token hashes, expiry, revocation, device information, last-used timestamps and replacement-session references.
- OTP records support password-reset purpose, EMAIL/SMS channel, code hashes, expiry, consumption and verification attempts.
- Migration: `0001_slice_2_auth_security.sql`.
- OTP application workflows and delivery remain outstanding.

### Slice 3 — PostgreSQL tenant isolation

- Applied ENABLE and FORCE RLS to `users`, `groups`, `member_types`, `member_profiles`, `sessions` and `otp_codes`.
- `tenants` remains outside RLS for pre-authentication tenant discovery.
- `DatabaseService.withTenant()` validates tenant UUID and establishes transaction-local tenant context.
- Migration: `0002_slice_3_tenant_isolation.sql`.

### Slice 4 — Audit log foundation

- Added tenant-scoped `audit_logs` with actor, action, entity, optional reason/metadata and timestamp.
- RLS ENABLE and FORCE; missing tenant context fails closed.
- Runtime role has SELECT and INSERT only; UPDATE/DELETE/TRUNCATE are not granted.
- Migration: `0003_slice_4_audit_logs.sql`.
- Application audit workflows and ADMIN-only audit viewing remain outstanding.

### Slice 5 — Global identity lookup

- Added `user_identity_lookup` for tenant-scoped identity discovery across libraries.
- Email is normalized before HMAC-SHA-256 hashing; phone is normalized to E.164 with Kenya as default region.
- Raw email/phone are not stored in the global lookup table.
- Added restricted identity lookup, synchronization and deletion functions owned by `lms_identity_owner`.
- Runtime `lms_app` cannot directly access the lookup table.
- Migration: `0004_slice_5_identity_lookup.sql`.

### Authentication service foundation (Historical foundation note)

- Identity normalization and lookup services exist.
- Argon2id password hashing and credential verification exist.
- Access and library-selection token signing/verification services exist.

### Implementation Record — v1.0 Authentication and Access Control (21 November 2026)

#### 1. Drizzle ORM Policy for Application Queries

- **Decision**: All application CRUD operations across authentication, sessions, users, members, and OTP must use Drizzle ORM query builders (`tx.select()`, `tx.insert()`, `tx.update()`, `tx.delete()`).
- **Rationale**: Enforces type safety, eliminates handwritten raw SQL risks, and ensures schema synchronicity.
- **Exceptions**: The two approved PostgreSQL exceptions remain: `DatabaseService.withTenant()` (`set_config('app.tenant_id', ..., true)`) and the three restricted SECURITY DEFINER procedures in `identity_private`.
- **Health Check**: Replaced `this.pool.query('SELECT 1')` with Drizzle's `this.db.execute(sql\`SELECT 1\`)`.

#### 2. First-Login Password Change Enforcement

- **Decision**: Added `must_change_password BOOLEAN NOT NULL DEFAULT FALSE` to `users` via migration `0005_auth_4_first_login_password_change.sql`. Staff-provisioned accounts (Members and Librarians) are created with `must_change_password = true`.
- **Enforcement**: Included `mustChangePassword` in the signed access-token payload. `AccessTokenGuard` checks this claim and returns `403 Forbidden` (`Password change required on first login`) for all endpoints except `POST /api/auth/change-password`, `POST /api/auth/logout`, and `GET /api/auth/sessions`.
- **Frictionless First Password Change**: On first login (`mustChangePassword: true`), `currentPassword` is optional to prevent user frustration with lengthy, random 32-character temporary passwords. The user sets their preferred new password directly (minimum 8 characters, `@MinLength(8)`). Upon success, `must_change_password` is set to `false`. Subsequent regular password changes strictly require providing and validating the current password.

#### 3. Password Reset OTP Design

- **Decision**: Implemented `OtpService` utilizing the existing `otp_codes` table.
- **Specifications**: 6-digit cryptographically random numeric code (`randomInt(100000, 1000000)`), hashed with Argon2id, 15-minute expiration window, maximum 5 invalid verification attempts before lockout.
- **Consumption & Security**: Atomic single-use consumption (`consumed_at = NOW()`) inside a transaction that updates the user's password, resets `must_change_password = false`, revokes all active sessions via `SessionService.revokeAllUserSessions()`, and records an immutable audit log (`PASSWORD_RESET_COMPLETED`).
- **Anti-Enumeration**: `POST /api/auth/forgot-password` returns a generic response (`If an account exists, a reset code has been sent.`) regardless of whether the identifier exists or is malformed.

#### 4. Session Management, Rotation, and Replay Detection

- **Decision**: Refresh tokens are rotated on every invocation of `POST /api/auth/refresh`.
- **Replay Protection**: If an already-rotated refresh token hash is presented, the system detects a potential replay attack, logs a security warning, and revokes the entire session lineage.
- **Revocation**: Users can list their active sessions (`GET /api/auth/sessions`), revoke specific sessions (`POST /api/auth/sessions/:sessionId/revoke`), or revoke all other sessions during password changes.

#### 5. Staff User Directory Permissions and Exposure

- **Decision**: Endpoints `GET /api/users` and `GET /api/users/:userId` are restricted exclusively to `ADMIN` and `LIBRARIAN` roles within the caller's tenant.
- **Privacy Protections**: Query projections strictly whitelist safe fields (`id`, `fullName`, `email`, `phone`, `role`, `status`, `createdAt`, and member profile details). Password hashes, OTP codes, refresh token hashes, and internal encryption keys are never exposed.

#### 6. Self-Service Profile and Soft Account Deactivation

- **Decision**: Endpoints `GET /api/profile`, `PATCH /api/profile`, and `DELETE /api/profile` allow authenticated users to manage their own accounts only.
- **Immutability of Privileges**: Profile updates forbid modifying `role`, `tenantId`, `status`, or credentials.
- **Soft Deactivation**: `DELETE /api/profile` performs a soft deactivation by setting `status = 'SUSPENDED'`, revoking all active sessions, and recording an audit event. Member profiles, loans, and fines remain intact.
- **Last-Account Invariant Protection**: Under a `SELECT ... FOR UPDATE` transaction lock, the system verifies that the last active `ADMIN` cannot deactivate their account, and the last active `LIBRARIAN` cannot deactivate their account.

#### 7. Role Promotion

- **Decision**: Implemented `POST /api/users/:userId/promote`.
- **Constraints**: Restricted exclusively to `ADMIN`. The target user must currently have the role `LIBRARIAN` in the same tenant. Self-promotion is rejected. Demotion is not implemented. Target user active sessions are revoked to force re-authentication with new privileges.

#### 8. Notification & OTP Delivery Fallbacks

- **Decision**: Added delivery adapters for SMTP (Email) and Africa's Talking (Kenyan SMS). In `development` and `test` environments, when provider credentials are unset, the system logs the OTP code to the debug logger rather than failing the request. In `production`, unconfigured providers throw `ServiceUnavailableException`.

#### 9. Frontend Mobile-First Architecture

- **Decision**: Built mobile-first responsive interfaces using Next.js 16 (App Router) with Next.js rewrite reverse proxying `/api/:path*` to the NestJS API engine. Accessible on low-end Android browsers over slow connections.

#### 10. Member Types and Borrowing Policy Matrix (MEM-2, ADM-2)

- **Decision**: Adopted Option B (Matrix Architecture) separating patron classification from borrowing policies. The `member_types` table stores category identity (`name`, `description`, `is_active`), while `loan_policies` is keyed by `(tenant_id, member_type_id, item_format)`.
- **Borrowing & Fine Rules Co-location**: Co-located loan duration (`loan_duration_days`), loan caps (`max_concurrent_loans`), and renewals (`max_renewals`) with fine terms (`grace_period_days`, `daily_fine_minor_units`, `max_fine_minor_units`) per item format.
- **Data Integrity Constraints**: Enforced check constraints for positive loan duration and concurrent loans (`> 0`), and non-negative renewals, grace days, and fine amounts (`>= 0`).
- **Tenant Isolation**: Applied PostgreSQL RLS `ENABLE` and `FORCE` on `loan_policies` with tenant check policies.
- **RBAC**: Member type and policy mutation endpoints (`POST`, `PATCH`, `DELETE`) are strictly restricted to `ADMIN`. Member type discovery (`GET /api/member-types` and `GET /api/members/types`) is accessible to both `ADMIN` and `LIBRARIAN` for patron registration.
- **Audit Logging**: All policy creation, updates, and deletions are recorded in `audit_logs` immutably.
- **Existing Loans Protection**: Loan terms will be captured at checkout (CIR-1) ensuring existing loans preserve the terms under which they were issued even when policies change.

#### 11. Security Hardening, Helmet, Rate Limiting Decoupling, and Redis Caching

- **Helmet & HTTP Security Headers**: Applied `helmet` middleware in `main.ts` with Content-Security-Policy (CSP), Strict-Transport-Security (HSTS preload, 1 year), `frameguard: { action: 'deny' }`, `noSniff: true`, `referrerPolicy: strict-origin-when-cross-origin`, and `hidePoweredBy`. Mirrored security headers in `apps/web/next.config.ts`.
- **Sensitive API Cache Suppression**: Enforced `Cache-Control: no-store, no-cache, must-revalidate, proxy-revalidate`, `Pragma: no-cache`, `Expires: 0` headers on all API responses to ensure patron credentials, tokens, and records are never stored in browser history or intermediary caches.
- **Architectural Decoupling of Rate Limiting**: Cleaned up `apps/api/src/redis/`. Moved `rate-limit.guard.spec.ts` to `src/common/guards/rate-limit.guard.spec.ts` alongside `rate-limit.guard.ts`. Deleted backward-compatibility shim files (`src/redis/rate-limit.guard.ts`, `src/redis/rate-limit.decorator.ts`, `src/auth/auth-rate-limit.constants.ts`). `src/redis/` now exclusively houses Redis connectivity, health, and caching services.
- **Reverse Proxy and IP Resolution**: Configured Express `trust proxy` and updated `RateLimitGuard` to inspect `x-forwarded-for` proxy headers before falling back to `req.ip` or socket address, ensuring accurate per-client rate limiting behind Next.js, nginx, or Cloudflare.
- **Payload Denial-of-Service Defense**: Restricted Express body parser payloads to 1MB (`express.json({ limit: '1mb' })` and `express.urlencoded({ limit: '1mb' })`).
- **Redis Caching Architecture**: Implemented typed caching primitives (`get<T>`, `set`, `del`, `delByPattern`, `has`) in `RedisService`. Applied tenant-scoped caching (`cache:member-types:${tenantId}`) with automatic cache invalidation on member type and policy mutations. Non-blocking error handling ensures database fallbacks if Redis cache operations fail.

#### 12. Core Circulation Engine (CIR-1 through CIR-5, SRC-1, SRC-2)

- **Atomic Transactions & Cache Invalidation**: Checkout and return operations run inside transaction-local tenant context, automatically updating copy statuses (`AVAILABLE` <-> `ON_LOAN`) and evicting tenant-scoped Redis catalogue caches (`cache:catalogue:${tenantId}:*`).
- **Fine Calculation in Minor Units**: Returned loans calculate overdue days minus format grace period, computing fine minor units capped at the policy max fine.
- **Renewals**: Protected against maximum renewal limits and overdue blocks.
- **Full-Text Search & Multi-Criteria Filtering**: Search operates via PostgreSQL GIN tsvector with ranking and format/category/availability filters.

#### 13. Modular Feature-First Frontend Architecture, Tailwind CSS v4 Tokens & RBAC

- **Architecture**: Separated monolithic pages into encapsulated feature directories (`features/auth`, `features/catalogue`, `features/categories`, `features/circulation`, `features/member-types`, `features/users`) with thin Next.js route wrappers in `app/`.
- **Tailwind CSS v4 Theming**: Centrally configured semantic CSS tokens (`--primary`, `--surface`, `--border`, `--muted`, `--danger`, etc.) via `@theme inline` in `app/globals.css`, eliminating hardcoded color utilities across components.
- **Declarative RBAC**: Centralized `PERMISSIONS` constants, `ROLE_PERMISSIONS` matrix for all 6 roles (`ADMIN`, `LIBRARIAN`, `TEACHER`, `MEMBER`, `PARENT`, `GUEST`), and `<Can>` / `<RequirePermission>` components. Enforced "hide if no permission; disable with explanation if permitted but blocked by business rules".
- **Feedback & Boundaries**: Standardized on `useToast()` notifications, accessible alerts, React `ErrorBoundary` wrappers, and Next.js root `error.tsx` / `not-found.tsx` fallbacks.

#### 14. Dedicated Platform Super Admin Architecture (PLAT-1 through PLAT-6)

- **Strict Tenant Boundary Preservation**: Platform Super Admin privileges are kept completely outside tenant role enums (`ADMIN`, `LIBRARIAN`, etc.) and outside tenant RLS policies. Super Admins do not belong to individual library tenants and cannot bypass tenant data isolation.
- **Two-Step TOTP Multi-Factor Authentication (MFA)**: Super Admin authentication requires a two-step handshake: email + Argon2id password verification followed by 6-digit TOTP verification (`otplib`). MFA secrets are encrypted at rest using AES-256-GCM.
- **Isolated Platform Session Cookies**: Super Admin sessions use dedicated HttpOnly, SameSite=Lax cookies (`lms_platform_access`, `lms_platform_refresh`), preventing cross-contamination with tenant staff session cookies.
- **Telemetry & Health Monitoring**: Dedicated system monitoring endpoints (`GET /api/platform/monitoring`, `/health/live`, `/health/ready`) collect live PostgreSQL/Redis connectivity, process memory, and uptime metrics.

#### 15. Centralized Frontend API Registry

- **Strict Single Source of Truth**: All backend API endpoint paths are declared in `apps/web/lib/api/endpoints.ts` under the typed `ENDPOINTS` dictionary.
- **Prohibition of Direct Hardcoded URLs**: Direct `/api/...` strings are prohibited across all frontend components, hooks, and services. Dynamic path constructors accept parameters safely (e.g. `ENDPOINTS.PUBLIC.CATALOGUE_BOOK(slug, bookId)`).

#### 16. Fault Tolerance, Error Boundaries, and Resilient Bulkheading

- **Route Group Bulkheading**: Independent Next.js `error.tsx` error boundaries are deployed at `(workspace)/error.tsx`, `(platform)/error.tsx`, and `(public)/error.tsx`. A runtime failure in one subsystem (e.g. reports or public browsing) cannot crash or block navigation in staff circulation desks.
- **Graceful Metric Degradation**: Secondary components (such as dashboard KPI charts or telemetry monitors) catch downstream errors and display non-blocking warning notices rather than crashing the view.
- **Fail-Safe Database Fallbacks**: Public catalogue slug resolution falls back safely to `library_code` if schema migrations are in flight, preventing 500 errors.

#### 17. CIR-9 Lost and Damaged Copy Handling & Replacement Charges

- **Circulation & Inventory Integration**: Marked lost or damaged items close active loans automatically, transition physical copy statuses with mandatory reason capture and timestamped notes, and debit replacement charges directly to the append-only fine ledger (`fine_entries`).

#### 18. KDPA 2019 Legal & Policy Framework

- **Public Legal Center**: Deployed 9 Kenya Data Protection Act 2019 compliant legal policies at `/legal/*` covering Terms of Service, Privacy Policy, Acceptable Use, Cookies, Account Access, Information Security, Data Retention & Disposal, Minor & Student Protection, and Service Level Agreements.

#### 19. Full-Stack Docker Production Topology & Auto-Migrator

- **Containerized Stack**: Complete multi-container orchestration in `docker-compose.yml` including PostgreSQL 16 Alpine, Redis 7 Alpine, standalone database migration runner (`apps/api/src/database/migrate.ts`), multi-stage NestJS API runner, and multi-stage Next.js Web standalone runner.

#### 20. Brand Architecture & Positioning

- **Platform Brand**: Commonplace.
- **Product Name**: Commonplace Library.
- **Tagline**: *"Every library. One connected world."*
- **Description**: *"Modern library management for a world of knowledge."*

## Open decisions / operational confirmations

1. Confirm production hosting, PostgreSQL version, backup/restore arrangements and cross-border data-transfer implications before production use with real member data.
2. Confirm a concrete retention/deletion schedule and minors' consent/guardian operational process before pilot onboarding.
3. Confirm the production email/SMS provider credentials, sender identity, delivery monitoring and cost controls before enabling notifications.

## Phase 0 Approved Architecture Decisions (10 December 2026)

| ID | Decision | Status |
| --- | --- | --- |
| D-01 | Migrate API routes to `/api/v1/...` (keeping `/api/...` aliased during frontend transition). | Approved |
| D-02 | Create separate Astro public website (`apps/site` for `complace.co.ke`) while keeping `apps/web` for the authenticated application (`app.complace.co.ke` / `<slug>.complace.co.ke`). | Approved |
| D-03 | Prioritize **email via Resend** over SMS. Log and notify key platform & auth events via email. Replace temporary passwords in email with single-use, time-limited, hashed **invitation links** across Super Admin → Tenant Admin → Librarian → Patron. | Approved |
| D-04 | Lost-book replacement policy: Tenant Admins configure a per-library default replacement amount, with optional per-title/per-copy override. | Approved |
| D-05 | Guardian portal MVP scope: Support both verified linkage/consent management and viewing linked minor's borrowing history within authorized scope. | Approved |
| D-06 | Payment integration: Support both manual payment recording by staff and M-Pesa integration (Phase 8). | Approved |
| D-07 | Teacher role: Each library configures its own Teacher borrowing/loan policy. | Approved |
| D-08 | Approve the 10,000-user workload model (20–50 libraries, 200–300 peak concurrent sessions, 30–50 req/s peak, server-side checkout p95 < 300ms / max < 1s) and paid production hosting upgrade plan (always-on API/worker, Neon Postgres, dedicated Redis, Vercel Pro). | Approved |

## Database runtime-role permissions

- The shared `lms_app` database role receives only the table operations required by the API.
- Tenant-owned tables remain protected by PostgreSQL row-level security; table grants do not replace tenant context or RLS policies.
- The core users, groups, member profiles, sessions, and OTP tables are granted CRUD access to `lms_app` because the API and database integration suite exercise those operations.
- The global identity lookup table remains explicitly inaccessible to `lms_app`; it is accessed only through restricted `SECURITY DEFINER` functions owned by `lms_identity_owner`.
