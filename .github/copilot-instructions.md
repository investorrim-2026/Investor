# Copilot / AI Agent Instructions — RIM (investment platform MVP)

Quick orientation
- Tech stack: **Backend** = NestJS (TypeScript) + Prisma (DB), **Frontend** = React + Vite. API routes are served under the global prefix `/api` (see `backend/src/main.ts`).
- DB: Prisma schema at `backend/prisma/schema.prisma` (default `sqlite` via `DATABASE_URL`), migrations in `backend/prisma/migrations/`.

Important workflows & commands
- Start dev environment (both services):
  - From repo root: `npm run start:dev` (uses `concurrently` to run backend & frontend)
  - Backend only: `cd backend && npm run start:dev`
  - Frontend only: `cd frontend && npm run dev`
- Backend maintenance:
  - Run tests: `cd backend && npm test` (Jest e2e/unit tests run against an in-memory sqlite DB)
  - Prisma migrations: `cd backend && npm run prisma:migrate`
  - Generate Prisma client: `cd backend && npm run prisma:generate`
  - Lint: `cd backend && npm run lint` (and `cd frontend && npm run lint`)
- Full e2e (Playwright): `npm run playwright:test` from repo root — this sets `ENABLE_TEST_ROUTES=true` so the backend exposes test-only endpoints used by tests.
  - Playwright tests also accept `BACKEND_URL` and `FRONTEND_URL` env vars if you want to target custom hosts (see `test/e2e/*` and `playwright.config.ts`).

Key environment variables and defaults
- `DATABASE_URL` — Prisma DB connection. Default is sqlite in the schema.
- `JWT_SECRET` — used to sign auth tokens. Default fallback in code: `'change-me'` (override in env for any realistic environment).
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` — for Stripe integration; webhook signature verification is conditional on `STRIPE_WEBHOOK_SECRET` (see `backend/src/payments/stripe.webhook.controller.ts`).
- `ONFIDO_API_KEY` — if missing KYC goes through a **mock** flow (see `backend/src/kyc/kyc.service.ts`).
- `ENABLE_TEST_ROUTES=true` — must be set to enable endpoints in `backend/src/test/test.controller.ts` (used by Playwright e2e).

Project-specific conventions & patterns (concrete, discoverable)
- API prefix & pipes: The app sets `app.setGlobalPrefix('api')` and uses `ValidationPipe({ whitelist: true })` globally — incoming payloads are stripped of unexpected fields (file: `backend/src/main.ts`).
- Auth patterns:
  - JWT tokens are signed/verified with `jsonwebtoken`; `JwtAuthGuard` verifies token and attaches a minimal `req.user` object (id, email, kycStatus, role) to the request (file: `backend/src/auth/jwt-auth.guard.ts`).
  - Admin checks use `AdminGuard` which expects `user.role === 'admin'` (file: `backend/src/auth/admin.guard.ts`).
- KYC flow:
  - If `ONFIDO_API_KEY` is not set, `KycService.initForUser()` creates a `mock` record and returns a mock URL (see `backend/src/kyc/kyc.service.ts`).
- Stripe webhooks:
  - `main.ts` configures `express.json({ verify: (req,_res,buf) => req.rawBody = buf })` so webhook signature verification can use the raw body (see `backend/src/main.ts`).
  - `stripe.webhooks.constructEvent` is used when `STRIPE_WEBHOOK_SECRET` is present; controller also implements idempotency by checking `transaction.stripeEventId` uniqueness (see `backend/src/payments/stripe.webhook.controller.ts`).
- Test-only endpoints: `POST /api/test/clear` and `POST /api/test/promote` require `ENABLE_TEST_ROUTES=true`. Playwright e2e tests rely on these routes to setup/clean state (see `backend/src/test/test.controller.ts` and `test/e2e/*`).

Testing notes & examples
- Jest/Nest e2e tests create a test Nest app via `Test.createTestingModule(...)` and use `PrismaService` to prepare/clean the DB (see `backend/test/*.e2e.spec.ts`).
- Example: the Stripe webhook tests set `process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test'` to exercise signature verification logic and also validate idempotency behavior (`backend/test/webhook.e2e.spec.ts`).
- Playwright flows (UI + backend): example end-to-end flow in `test/e2e/admin-kyc.spec.ts` that registers users, promotes an admin using test routes, and exercises the UI admin KYC approval flow.

Developer checklist for changes/PRs (minimal, actionable)
- Run `npm run lint` (backend & frontend) and `cd backend && npm test`.
- If changing DB models, add a Prisma migration: `cd backend && npm run prisma:migrate` and `npm run prisma:generate`.
- If adding or modifying webhook behavior, update `backend/test/webhook.e2e.spec.ts` (signature & idempotency tests are important).

Files of interest (quick references)
- App bootstrap & global config: `backend/src/main.ts`
- Auth: `backend/src/auth/*` (`jwt-auth.guard.ts`, `admin.guard.ts`, `auth.service.ts`)
- KYC: `backend/src/kyc/*` (`kyc.service.ts`, `admin.controller.ts`)
- Payments / Stripe webhook: `backend/src/payments/stripe.webhook.controller.ts`
- Test helper routes: `backend/src/test/test.controller.ts`
- Prisma schema & migrations: `backend/prisma/schema.prisma`, `backend/prisma/migrations/`
- Playwright e2e tests: `test/e2e/*.spec.ts`

If anything above is unclear or you'd like additional examples/snippets (e.g., typical PR template lines, or explicit code-writing constraints), tell me which areas to expand. I can iterate quickly. ✅