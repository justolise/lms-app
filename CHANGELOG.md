# Changelog

## [0.16.0](https://github.com/justolise/lms-app/compare/v0.15.0...v0.16.0) (2026-12-14)


### Features

* **api,db:** Phase 4 per-title and per-copy lost replacement amount overrides ([85a3f96](https://github.com/justolise/lms-app/commit/85a3f96af2e29b7ef8b5ef9b0854820f44967fd2))
* **api,db:** Phase 8 manual and M-Pesa STK payments with idempotent reconciliation ([6f2b398](https://github.com/justolise/lms-app/commit/6f2b398c31752840c30869c2340c91395f00b3e1))
* **api,db:** Phase 9 notification_attempts tracking and exponential backoff ([9f09840](https://github.com/justolise/lms-app/commit/9f098407ee295e02885662d75bb42ba793c93c11))
* **api,web,db:** Phase 5 minor protection, consent records, and Guardian Portal ([5fbfec0](https://github.com/justolise/lms-app/commit/5fbfec05f76cbb5a227b5b003b7dec02d7ab4c7d))
* **api,web:** Phase 2 worker split, invitation onboarding, and email-first auth alerts ([d4091c8](https://github.com/justolise/lms-app/commit/d4091c8b5f880dc6590ca05d1191be0a092e95a8))
* **api,web:** Phase 3 invite-link onboarding UI and TenantSettings API/UI ([9af7540](https://github.com/justolise/lms-app/commit/9af7540eab0c1b639a890ffb05a2a698a58069e0))
* **api:** add Resend HTTPS API support for email delivery ([bc66bba](https://github.com/justolise/lms-app/commit/bc66bbab7f8cf9d983ff5354b2b2037be1af8bb1))
* **api:** Phase 4 enforce CSRF Origin validation and harden wildcard CORS matching ([3d4b49a](https://github.com/justolise/lms-app/commit/3d4b49a8a8197053fa6ec3c1786ea7d467f899cb))
* **api:** Phase 6-7 teacher borrowing policy and PostgreSQL concurrency e2e test ([f1896ff](https://github.com/justolise/lms-app/commit/f1896fffd6fdb571482d8db3ad5fc08c6b37b9cd))
* **api:** send automatic onboarding email when provisioning tenant admin ([060a7f2](https://github.com/justolise/lms-app/commit/060a7f28d08431ef965d9ea381b86ddfd496ca92))
* **api:** support REDIS_KEY_PREFIX for shared Redis instances ([68edfd4](https://github.com/justolise/lms-app/commit/68edfd45b3944e054bfb9f164a67eaaaa9a7437e))
* **brand,ui:** Phase 6 update ComPlace logos/icons, unify copy, and harden mobile overflow ([9496874](https://github.com/justolise/lms-app/commit/949687490c09ff97159b2c52bb7c97f7f36b8f16))
* **brand:** update library hero image with sunlit Nairobi public library interior ([a5291c9](https://github.com/justolise/lms-app/commit/a5291c9f4b690ae926f39387c20efd48bd2768c1))
* **db,api,web:** Phase 1 invitations/tenant_settings schema, RLS, and /api/v1 versioning ([653f9a4](https://github.com/justolise/lms-app/commit/653f9a429b9812d6f5473c764aaa64a987399dc4))
* **site,web,api:** unify Tailwind theme, migrate public pages, and enable tenant subdomain routing ([50c46bb](https://github.com/justolise/lms-app/commit/50c46bb995d88b3055c8c2fcfecb619ca03d9111))
* **site:** add dark mode theme toggle, SEO metadata, robots.txt, and env-driven social links ([3ef884d](https://github.com/justolise/lms-app/commit/3ef884d6e68ebe92591d689b1b74b0e78d005a09))
* **site:** match apps/web 3-way light/dark/system theme switcher ([9fdc6ea](https://github.com/justolise/lms-app/commit/9fdc6ea0d484ac2604dda3ba1158459a9a5e9f33))
* **site:** Phase 11 scaffold Astro public website for ComPlace ([fe7cd5f](https://github.com/justolise/lms-app/commit/fe7cd5f78a1c051365a0d1bf6300b0f218d95076))
* **site:** Phase 3 centralize env config and add live library directory hydration ([131b979](https://github.com/justolise/lms-app/commit/131b9796e0b0b004e81a2a2a7de11a14f2f59d0c))
* **ui:** add mobile hamburger menu in site and move theme switcher to menu + align logo in web ([315702d](https://github.com/justolise/lms-app/commit/315702dce28ec38d00424a0f068366a373874031))
* **web:** Phase 2 add workspace/platform error boundaries and WidgetErrorBoundary ([da7edaa](https://github.com/justolise/lms-app/commit/da7edaa8f4f52492945e13209624166a7d61e195))
* **web:** Phase 2 migrate to proxy.ts with full tenant subdomain routing and tests ([902d453](https://github.com/justolise/lms-app/commit/902d4535142df140933ef3542c494a71144da6cd))


### Bug Fixes

* **api,worker:** Phase 7 pin PostgreSQL advisory locks to a dedicated pool client ([70b4d36](https://github.com/justolise/lms-app/commit/70b4d3696e7395d6a07ebb816abada10725b8510))
* **api:** return 409 ConflictException on duplicate phone when provisioning tenant admin ([ee5f962](https://github.com/justolise/lms-app/commit/ee5f962e5f194f3d55c890f0c226d41b0a64af3d))
* **auth,web:** enforce role-aware UI, reject unregistered subdomains, and scope subdomain login to tenant ([5ad1a51](https://github.com/justolise/lms-app/commit/5ad1a51a4b117009bacaf7b4c186d594c49ae247))
* **deps:** pin TypeScript to 6.0.3 for NestJS compatibility and CI ([d183758](https://github.com/justolise/lms-app/commit/d183758474ccefca7a6202cadc61297b4e3212a2))
* **security:** bind tenant routing and login to registered hostnames ([#96](https://github.com/justolise/lms-app/issues/96)) ([2432395](https://github.com/justolise/lms-app/commit/24323955f3b89e33d9411b1785157249cb77901b))
* **security:** P0 fail-closed tenant verification, hostname-path consistency, and tenant-bound auth ([33f3458](https://github.com/justolise/lms-app/commit/33f3458ca4cf50762a180b3ecc47de285b4d95f1))
* **security:** Phase 1 enforce HttpOnly-only auth, strict CSRF origin policy, and M-Pesa callback verification ([5fc43b7](https://github.com/justolise/lms-app/commit/5fc43b7f6eb2db1a409cb1c045e0e4a241eb5939))
* **site:** add Astro tsconfig.json and untrack generated .astro directory ([00264f8](https://github.com/justolise/lms-app/commit/00264f861c80fe04662e6b26ac1aa3249f2e1903))
* **web:** read tenant root domain strictly from env vars ([9114e00](https://github.com/justolise/lms-app/commit/9114e0016b2c31bf5c0e661470802fa3302bc497))


### Documentation

* **ops:** document /health/live vs /health/ready and Render Free outbox strategy ([1b1a24b](https://github.com/justolise/lms-app/commit/1b1a24b8317870e35c893ba088b3fd4284054c82))


### Code Refactoring

* **api:** centralize email templates and shared tenant/crypto helpers ([19182b1](https://github.com/justolise/lms-app/commit/19182b1124fb6dc96d449eb50f0eaaf7ca4df221))
* **api:** extract invitation and tenant-admin interfaces into dedicated files ([e7bf3fe](https://github.com/justolise/lms-app/commit/e7bf3fed99dec95331ad6f51eaec67ddd0cca72d))

## [0.15.0](https://github.com/justolise/lms-app/compare/v0.14.2...v0.15.0) (2026-12-08)


### Features

* **platform:** add library subdomain management ([a45df1c](https://github.com/justolise/lms-app/commit/a45df1c56697242ef22d76a5aea92c15e1cf593c))


### Bug Fixes

* **deploy:** remove unsupported Render Free shutdown delay ([18222d9](https://github.com/justolise/lms-app/commit/18222d986b18f7a8b6e86d7f802bb614092a130d))

## [0.14.2](https://github.com/justolise/lms-app/compare/v0.14.1...v0.14.2) (2026-12-08)


### Bug Fixes

* **build:** align web TypeScript with Nest-compatible v6 ([039a186](https://github.com/justolise/lms-app/commit/039a18660ef2f0a5445ed692f47fe2134b20a872))
* **build:** pin workspace TypeScript to Nest-compatible v6 ([b36a12a](https://github.com/justolise/lms-app/commit/b36a12ab9e2a80699dd5b3c0771e6fa921931fda))
* **build:** resolve NestJS TypeScript compiler version ([75b0ecb](https://github.com/justolise/lms-app/commit/75b0ecb5fc83377f04441f3b05df22f69ad8fabb))
* **deps:** keep NestJS on compatible TypeScript 6 ([7dfaa77](https://github.com/justolise/lms-app/commit/7dfaa7797f6bd16afb90bba27e4751e853870d02))
* **deps:** resolve all workspaces to TypeScript 6 ([03db157](https://github.com/justolise/lms-app/commit/03db157513df81f9e0a881518868cd2b21da011b))
* **deps:** resolve NestJS schematics with TypeScript 6 ([c4b67fa](https://github.com/justolise/lms-app/commit/c4b67fa2bbd260b970f651e4eec4b906982f5216))


### Documentation

* correct pnpm version in setup instructions ([89c5e93](https://github.com/justolise/lms-app/commit/89c5e9337b36cd5dc9fdffddc71d9c06c02441d9))

## [0.14.1](https://github.com/justolise/lms-app/compare/v0.14.0...v0.14.1) (2026-12-08)


### Bug Fixes

* **ci:** keep pnpm aligned with committed lockfile ([06ea14f](https://github.com/justolise/lms-app/commit/06ea14f06bac92fbc5d1c38729ec8bf03f80e02b))
* **ci:** keep pnpm aligned with committed lockfile ([b9d0a26](https://github.com/justolise/lms-app/commit/b9d0a26c66f869484a52325f08415ae63767504e))
* **ci:** keep pnpm aligned with committed lockfile ([f5bca26](https://github.com/justolise/lms-app/commit/f5bca26aab9472ac7fb81fdf790682353ae3a985))
* **ci:** keep pnpm aligned with committed lockfile ([2758641](https://github.com/justolise/lms-app/commit/27586417c663efc1e4cefe7d31f870877f893200))
* **ci:** keep pnpm aligned with committed lockfile ([431138a](https://github.com/justolise/lms-app/commit/431138ae8fc0b43088248b94a7149e5d7235347d))
* **ci:** keep pnpm aligned with committed lockfile ([3d25814](https://github.com/justolise/lms-app/commit/3d25814be0ce3b23136030521b8a74dfb22908b8))
* **ci:** keep pnpm CLI in sync with committed lockfile ([6fefb05](https://github.com/justolise/lms-app/commit/6fefb05b0486126474385e09729d25439edc35ed))
* **ci:** keep pnpm CLI in sync with committed lockfile ([fc20045](https://github.com/justolise/lms-app/commit/fc200455528c671ae64932037a6268c590e706aa))
* **ci:** keep pnpm CLI in sync with committed lockfile ([02eb264](https://github.com/justolise/lms-app/commit/02eb26432302e45ab4df5f021146e6bbbda4a11e))
* **ci:** keep pnpm CLI in sync with committed lockfile ([e4f966d](https://github.com/justolise/lms-app/commit/e4f966d0034429a9b9b964035f74fcd91bdfc8ca))
* **ci:** keep pnpm CLI in sync with committed lockfile ([99817b0](https://github.com/justolise/lms-app/commit/99817b0bed8dd8d2fa15d34c8fd4be2c14a6206b))
* **ci:** keep pnpm CLI in sync with committed lockfile ([509a08d](https://github.com/justolise/lms-app/commit/509a08d0138c832ccfe01ec10b0eee62f58227f8))
* **deps:** preserve complete pnpm lockfile formatting ([32cd0b4](https://github.com/justolise/lms-app/commit/32cd0b4bf91dd36196fcb231e19caba7bd2505d6))


### Documentation

* document the updated Node and pnpm toolchain ([3f2da76](https://github.com/justolise/lms-app/commit/3f2da76f997145f8eecf5fe7273c858ff192db15))
* record the refreshed CI action baseline ([ce80430](https://github.com/justolise/lms-app/commit/ce80430a28d387c3a1e344eac851c4c823ad0b76))

## [0.14.0](https://github.com/justolise/lms-app/compare/v0.13.0...v0.14.0) (2026-12-08)


### Features

* **INFRA:** Phase 4 — observability, health probes and central API registry ([548481e](https://github.com/justolise/lms-app/commit/548481ec9848175542236111e9a8ce2f67a6ca7f))
* **v1.0:** implement platform super admin, legal center, docker compose, and full documentation reconciliation ([b43c9d8](https://github.com/justolise/lms-app/commit/b43c9d88d63ee476f084c709d08889f69292ac75))
* **v1.0:** Platform Super Admin, Legal Center, Docker Stack, and Documentation Reconciliation ([fc6ce9c](https://github.com/justolise/lms-app/commit/fc6ce9ce17dfeedeb87e9f3ef5511eff4adba02c))
* **v1.0:** Platform Super Admin, Legal Center, Docker Stack, and Documentation Reconciliation ([fc6ce9c](https://github.com/justolise/lms-app/commit/fc6ce9ce17dfeedeb87e9f3ef5511eff4adba02c))
* **web:** implement ComonPlace brand identity ([286abe7](https://github.com/justolise/lms-app/commit/286abe767bd65f387e356cf4206841518c3b19ae))
* **web:** implement tenant-scoped workspace routing (/libraries/[slug]/workspace/*) with fail-closed tenant boundary ([f6c2b3f](https://github.com/justolise/lms-app/commit/f6c2b3fe73fcd8088ec662318143af148d280e58))
* **web:** restore Topbar to tenant workspace shell ([5b503fd](https://github.com/justolise/lms-app/commit/5b503fd03796a22a8badfc312104ce680066e08f))


### Bug Fixes

* **api:** add tsx devDep and platform:bootstrap:dev script — no nest build required ([4053d20](https://github.com/justolise/lms-app/commit/4053d2072729e6abce65f2c8b6b1f56240adc42d))
* **api:** add typeRoots to resolve @types/node in pnpm monorepo for IDE language server ([3a3dc0f](https://github.com/justolise/lms-app/commit/3a3dc0ffdd446a969acbb18165b8319c2e9a7fb3))
* **api:** allow optional idNumber on SubmitMembershipEnquiryDto and clean up cast ([73da466](https://github.com/justolise/lms-app/commit/73da466b0182713ac623c77b185fdd1b4384df87))
* **api:** exclude vitest/globals from build tsconfig — nest build no longer fails on missing test types ([4d95c4c](https://github.com/justolise/lms-app/commit/4d95c4cd039ad8c084e70f372b4fe2326f0b23d5))
* **api:** pass --env-file to db:migrate so DATABASE_URL is loaded from .env ([a9c50d5](https://github.com/justolise/lms-app/commit/a9c50d507c29ed645e40084bbfb0ea584427749b))
* **api:** remove redundant idNumber declaration in MembershipEnquiryDto ([06270b4](https://github.com/justolise/lms-app/commit/06270b4944cb7280902ce12522ca36f1d528a42f))
* **AUTH-2:** clarify anonymous guest token roles ([c71d5a6](https://github.com/justolise/lms-app/commit/c71d5a6b2687d469b322fee3509d419e8aaf7b7b))
* **auth:** auto-logout on password change and resolve first-login profile gate ([ecc0cf6](https://github.com/justolise/lms-app/commit/ecc0cf6165d5f401c79f600d1d801c1adbfb17c5))
* **platform:** 24h persistent super admin session, safe cookie parsing, and tenant directory response unpacking ([406ab61](https://github.com/justolise/lms-app/commit/406ab610c0229465dab27690a441031f84786353))
* **platform:** populate email and phone on tenant admin user insert and accept both temporaryPassword and password ([71ade6f](https://github.com/justolise/lms-app/commit/71ade6f1b7d4d699778d2b35db20d14302334313))
* **security & reliability:** fail-closed tenant routing, platform MFA enforcement, background notification scheduler, and redis startup resilience ([f8f026b](https://github.com/justolise/lms-app/commit/f8f026ba716598042e7b66ecaac1a613d4fe4c90))
* **security:** patch vulnerable transitive dependencies ([e1c32d5](https://github.com/justolise/lms-app/commit/e1c32d593f97c995618a8f554affc77176d5a1f0))
* **web:** clear all biome lint errors and refine workspace shell ([021a614](https://github.com/justolise/lms-app/commit/021a614e1aea2b18dec0ee1e5ad388b69d2d8e3a))
* **web:** preserve children in platform and workspace shells to prevent dropped instant navigation segments ([2373295](https://github.com/justolise/lms-app/commit/2373295e8a27085ceaeff90e46ffc761cbb6b003))
* **web:** remove public navbar/footer from tenant workspace routes ([cc2286f](https://github.com/justolise/lms-app/commit/cc2286f8c7c8f063ce77f8c57ad02e7a5a127a4f))


### Performance Improvements

* **api,web:** unified platform audit trail, eliminate N+1 catalogue/loan subqueries, and add query-path DB indexes ([f2c8f77](https://github.com/justolise/lms-app/commit/f2c8f774db9bd61911942cec687c8162cddaad5e))


### Code Refactoring

* **INFRA:** enforce ENDPOINTS registry across entire frontend — zero hardcoded API strings ([4b7d510](https://github.com/justolise/lms-app/commit/4b7d51086370c86e3ea0a91b11701d36f0e6bc3d))

## [1.0.0](https://github.com/justolise/lms-app/compare/v0.13.0...v1.0.0) (2026-11-23)


### Features

* **platform:** implement Platform Super Admin workspace with TOTP MFA, tenant provisioning, live system monitoring, and immutable audit logs (PLAT-1..6)
* **api:** centralize all frontend API endpoints into `lib/api/endpoints.ts` with zero raw api strings
* **legal:** implement 9 KDPA-compliant legal policies and responsive legal center layout (PLAT-POL-01..09)
* **infra:** full production Docker Compose stack with Alpine multi-stage Dockerfiles and automated migration runner
* **resilience:** implement route-level error boundaries and dashboard metric graceful degradation
* **brand:** Commonplace brand identity, 5-nav public shell, and tenant portal routes (`/libraries/[slug]`)


### Documentation

* align all repository markdown documentation (`README.md`, `PROGRESS.md`, `DECISIONS.md`, `architecture.md`, `runbook.md`, etc.) with verified v1.0 state (349 unit tests, 48 routes, 15 migrations)

## [0.13.0](https://github.com/justolise/lms-app/compare/v0.12.0...v0.13.0) (2026-11-23)


### Features

* **circulation:** implement CIR-9 lost and damaged copy fees & replacement charges ([15b1f54](https://github.com/justolise/lms-app/commit/15b1f540594227796c4175c089002b71678e4b7d))

## [0.12.0](https://github.com/justolise/lms-app/compare/v0.11.0...v0.12.0) (2026-11-23)


### Features

* **auth:** unified smart email/phone login with auto-detection ([395f33d](https://github.com/justolise/lms-app/commit/395f33d88fef4803e61b985f288570bcaf0078f1))
* **notifications:** implement NOT-1 email and NOT-2 SMS notifications ([8ef95f8](https://github.com/justolise/lms-app/commit/8ef95f8e67e6eee5b352a0785c655ade38eee7a2))


### Documentation

* update PROGRESS.md with unified login auto-detection and 286 tests ([7aa7f51](https://github.com/justolise/lms-app/commit/7aa7f512cc972096600dd93a9d4d92127da79084))

## [0.11.0](https://github.com/justolise/lms-app/compare/v0.10.0...v0.11.0) (2026-11-22)


### Features

* **admin:** implement ADM-1 library profile, relocate theme to user settings, and sticky sidebar/topbar layout ([a027c19](https://github.com/justolise/lms-app/commit/a027c19a509059834cda04188474a7ca723ce33f))
* **auth,dashboard:** add password visibility toggle, matching bar, complexity meter & role-aware patron dashboard ([805faba](https://github.com/justolise/lms-app/commit/805faba431177f5a9786a3837c9bac646b07a342))
* **catalogue:** add card/grid view and list view with visible book covers ([0b33403](https://github.com/justolise/lms-app/commit/0b33403fd43900ab211e602804b0afc17b6e1415))
* **catalogue:** auto-retrieve book covers from Open Library via ISBN ([371f027](https://github.com/justolise/lms-app/commit/371f0272869935f9136c035cdc8a52e6d2196d5c))
* **catalogue:** implement INV-2 lost, damaged, and withdrawn copy tracking with reasons ([f60d9fa](https://github.com/justolise/lms-app/commit/f60d9fab41df9193241c2a7e6fd81d15dabc8d08))
* **ui:** add dedicated library info views and dashboard quick-info badges ([630b1a1](https://github.com/justolise/lms-app/commit/630b1a11e01a932b349922a81243b9d6fd9c2198))
* **workspace:** show library name and branding for logged-in users ([d8f1899](https://github.com/justolise/lms-app/commit/d8f189990a774d483ca74e7e7b553c695ef95d43))


### Bug Fixes

* **settings:** resolve build errors, apply migration, refine shell layout ([8905b06](https://github.com/justolise/lms-app/commit/8905b066779031da948cd164b4ebf35a9c33a6d0))

## [0.10.0](https://github.com/justolise/lms-app/compare/v0.9.0...v0.10.0) (2026-11-22)


### Features

* **reports,dashboard:** implement RPT-1 circulation and executive dashboard ([ec3f309](https://github.com/justolise/lms-app/commit/ec3f309fdb8eb357eafa39586b400df555f5ad60))


### Bug Fixes

* **env:** update REDIS_URL to include devpassword matching compose.yaml ([1e4860a](https://github.com/justolise/lms-app/commit/1e4860a01cdfa2169b1b824fd5c3b273903b77b9))
* **reports:** provide TokenModule and SessionModule dependencies for AccessTokenGuard in ReportsModule ([bbda3b4](https://github.com/justolise/lms-app/commit/bbda3b4c8515c3193639d7af0e761d87296cc949))
* **web:** set Next.js dev port to 3001 to prevent EADDRINUSE conflict with API ([8b29b3d](https://github.com/justolise/lms-app/commit/8b29b3dea82506143e8fd15bf5ee944c696ae6ca))

## [0.9.0](https://github.com/justolise/lms-app/compare/v0.8.0...v0.9.0) (2026-11-22)


### Features

* **auth,web:** extend session to 24h, auto-redirect on expiry, and clean sessions from profile UI ([507e716](https://github.com/justolise/lms-app/commit/507e716e15834af9ca11c38a8cf42998aeb10622))
* **members:** MEM-1, MEM-4 + lint clean (0 warnings) ([bab985a](https://github.com/justolise/lms-app/commit/bab985ae72a47284f603da418239d642f349a955))


### Bug Fixes

* **circulation,members:** use jsonb_array_elements_text for authors field; fix enquiries route ordering ([7af0733](https://github.com/justolise/lms-app/commit/7af07331cbeddc8c0aa6ae58ef07316bb7c4cd54))
* **web:** refresh auth profile on login and redirect to dashboard ([9ef390b](https://github.com/justolise/lms-app/commit/9ef390b0a63c8dd312598da26fbd83b24cb49f94))


### Documentation

* **readme:** update project status, feature matrix, architecture, and verification metrics ([7a39aba](https://github.com/justolise/lms-app/commit/7a39aba9bcb484feb4e3a09f3fd0fae92c2d39ed))

## [0.8.0](https://github.com/justolise/lms-app/compare/v0.7.0...v0.8.0) (2026-11-22)


### Features

* **fines:** implement configurable fine rules, append-only fine ledger, payments with receipts, and waiver desk (FIN-1, FIN-2, FIN-3) ([27fbb42](https://github.com/justolise/lms-app/commit/27fbb4230967ed60aac13bca833a1b59ae903b49))
* **public:** tenant-specific catalogue with search and pagination, and public membership enquiry ([97ee2c9](https://github.com/justolise/lms-app/commit/97ee2c920463d6db0e641bfe1a92767ef91d8989))
* **web:** add library selection to enquiry UI and route via relative API proxy ([9eccc2b](https://github.com/justolise/lms-app/commit/9eccc2bcb182288e125d7bd13272bb1ddb702aaa))


### Bug Fixes

* **db:** apply holds and membership_enquiries migrations with idempotent RLS and grants ([bdc46ad](https://github.com/justolise/lms-app/commit/bdc46ad344d481d7f24edda0c3c73cb4e6a07972))
* **multi-tenant:** eliminate hardcoded tenant fallbacks and link library context across public routes ([24f123e](https://github.com/justolise/lms-app/commit/24f123ececdffd0a46a277be3870f913b6454a82))


### Documentation

* **progress:** update verification records for 228 tests, migration 0011, and multi-tenant hardening ([9f2c858](https://github.com/justolise/lms-app/commit/9f2c858b2733d9142c4a946e33143d33bca85c70))

## [0.7.0](https://github.com/justolise/lms-app/compare/v0.6.0...v0.7.0) (2026-11-22)


### Features

* **ui:** complete UI architecture, forest theme, route groups, and public module ([a259826](https://github.com/justolise/lms-app/commit/a2598268e53a04d67f31ca8e29a41eb57a93289c))

## [0.6.0](https://github.com/justolise/lms-app/compare/v0.5.0...v0.6.0) (2026-11-22)


### Features

* **holds:** implement holds & reservations (HLD-1, HLD-2, HLD-3) with checkout/return integration and UI ([67a9b74](https://github.com/justolise/lms-app/commit/67a9b74cd0788b4e8fe87d0a3f7c4146da5efe87))
* **web:** complete frontend integration for all backend features (members, sessions, loans ledger, catalogue edit/archive) ([2fa0f70](https://github.com/justolise/lms-app/commit/2fa0f70463c92f0aa8414c66c09e189ec34d0871))
* **web:** modular frontend architecture with Tailwind v4 tokens, RBAC, toasts, and error boundaries ([b9b8198](https://github.com/justolise/lms-app/commit/b9b819833c3451ff71b00015aec27b512bd561c5))


### Bug Fixes

* **auth,web:** scope selection cookie to / and remove nested form in circulation page ([ecd940b](https://github.com/justolise/lms-app/commit/ecd940b9cbfd88fcf276eb95ed715fdece41fda0))

## [0.5.0](https://github.com/justolise/lms-app/compare/v0.4.0...v0.5.0) (2026-11-22)


### Features

* **circulation:** implement CIR-1 to CIR-6 checkout, return, renewal, and barcode scanner ([88d0d3d](https://github.com/justolise/lms-app/commit/88d0d3de5919de6d145b2045a0d38db023eec7e2))


### Bug Fixes

* **circulation:** invalidate catalogue list cache on checkout and return ([652e8f3](https://github.com/justolise/lms-app/commit/652e8f31897aa6f1a5f3535eda4e27a30c89dd0e))

## [0.4.0](https://github.com/justolise/lms-app/compare/v0.3.0...v0.4.0) (2026-11-21)


### Features

* **catalogue:** integrate catalogue and categories in frontend and add search filters (SRC-1, SRC-2) ([#51](https://github.com/justolise/lms-app/issues/51)) ([31806a7](https://github.com/justolise/lms-app/commit/31806a76a2286e45dca2ff2bdcd00075c500c0d7))


### Bug Fixes

* **catalogue:** invalidate catalogue list cache when copies are added, updated, or withdrawn ([96279ac](https://github.com/justolise/lms-app/commit/96279ac7ca2e30d2e63e6f20b65380cd493c8fa8))
* **catalogue:** qualify catalogue_items.id in copy count subqueries ([#50](https://github.com/justolise/lms-app/issues/50)) ([b7f9418](https://github.com/justolise/lms-app/commit/b7f94186381294357593806ce471f3482d5722d6))
* **db:** add 0007 to migration journal and grant lms_app permissions on catalogue tables ([4382192](https://github.com/justolise/lms-app/commit/4382192f7fe0612ad8dc9041bea6a643ab656611))
* **db:** sequence table creation, unique indexes, and foreign keys in 0007_catalogue.sql ([ccafb18](https://github.com/justolise/lms-app/commit/ccafb18254fe6d5da37593575142f0ba3a0b8412))

## [0.3.0](https://github.com/justolise/lms-app/compare/v0.2.0...v0.3.0) (2026-11-21)


### Features

* **auth,policies:** complete AUTH-1-5, PO-1-4, MEM-2 and ADM-2 policy matrix ([df40249](https://github.com/justolise/lms-app/commit/df40249c23cc83d3df341cd7d8742b5f49130c3f))
* **catalogue:** implement CAT-1 through CAT-5 — catalogue, copies, categories ([10bc41c](https://github.com/justolise/lms-app/commit/10bc41c70a67f1e16be340a6eacdb33a5614b52e))
* **security:** apply helmet, dynamic env CORS, redis caching, and decouple rate limiting ([a23d45f](https://github.com/justolise/lms-app/commit/a23d45f7db73c7a4ca5174b7116fd411ddbb516e))


### Bug Fixes

* **api:** declare express dependency and import auth modules in catalogue and categories ([9be3873](https://github.com/justolise/lms-app/commit/9be38739bf66a11e35e90099c530405a5bb74689))
* **AUTH-2:** clarify anonymous guest token roles ([fa282d8](https://github.com/justolise/lms-app/commit/fa282d8e473e423633d22eec3f6c82f76b27dc75))
* **catalogue:** source Open Library and Google Books URLs from env vars ([dd377c5](https://github.com/justolise/lms-app/commit/dd377c5272e927a34f8b34049fbd361538bc9387))
* resolve CI typecheck and Semgrep configuration ([d35112e](https://github.com/justolise/lms-app/commit/d35112e2a399752bd119aec48c1f1658239206be))
* resolve web import ordering for CI ([82c9b1d](https://github.com/justolise/lms-app/commit/82c9b1d90d1aa40b0381dac0eba527275940afe0))


### Documentation

* add latest release badge to README ([daaa6c7](https://github.com/justolise/lms-app/commit/daaa6c714b9fcfcd6a43052342de2ba802ce0aac))
* elevate README to investor-grade pitch document ([971fd42](https://github.com/justolise/lms-app/commit/971fd4289e6350affc2e9e77766578a90ff76c99))
