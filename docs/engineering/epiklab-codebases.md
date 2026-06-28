---
title: "EpikLab Codebases — Backend & Frontend"
sidebar_label: "EpikLab Codebases"
last_update:
  date: 2026-03-21
  author: KB import
---

# EpikLab Codebases — Backend & Frontend

*Source: 2026-03-22_CLAUDE.md (backend), 2026-03-22_CLAUDE(1).md (frontend) · Last edited: 2026-03-21*

EpikLab is a dental lab management SaaS platform (epiklab.ai) split into two repositories: a Node.js + Express + Sequelize backend API and a React + TypeScript frontend dashboard.

| Repo | URL | Production | Staging |
|---|---|---|---|
| Backend | github.com/Doc-Shnkr/epiklab-backend | api.epiklab.ai | api.staging.epiklab.ai |
| Frontend | github.com/Doc-Shnkr/epiklab-frontend | www.epiklab.ai | staging.epiklab.ai |

## Backend (epiklab-backend)

### Stack

- **Runtime/Framework**: Node.js 20, Express 5.1
- **ORM/DB**: Sequelize 6 with the MySQL dialect (`mysql2` driver), MySQL on Google Cloud SQL (instance `epiklab-staging`)
- **Auth**: JWT (jsonwebtoken) + bcrypt; **Validation**: Joi schemas in every controller
- **File storage**: Google Cloud Storage for all files (order attachments, lab logos, warranty PDFs via signed URLs)
- **Email**: Nodemailer via Google Workspace SMTP; **SMS/WhatsApp**: AWS SNS + Interakt
- **Payments**: Razorpay (HMAC-SHA256 webhook signature verification)
- **PDF**: Puppeteer (Chromium in Docker); **Scheduling**: node-cron (3 jobs)
- **Container**: Docker → Google Cloud Run

### Structure

```
app.js                  # Entry point: middleware, route registration, error handler
config/database.js      # Sequelize instance (MySQL, pool, Unix socket / TCP+SSL)
config/config.js        # sequelize-cli config for migrations
models/                 # 43 Sequelize models (one per table, paranoid soft-delete)
controllers/            # 39 controllers (business logic, Joi validation)
routes/                 # 37 route files: lab-scoped + admin/ (10) + clinic (2)
middleware/             # auth.controller.js, auth.middleware.js, admin.middleware.js, auth.routes.js
migrations/             # 59 Sequelize migrations (all applied to staging/prod)
enum.js                 # 33 enums — single source of truth for all constants
gcs_handler/storage.js  # GCS signed URLs, upload/download/move/delete
whatsapp_handler/       # WhatsApp via Interakt API
email_handler/email.js  # Nodemailer via Google Workspace SMTP
aws_handler/sns.js      # AWS SNS SMS/WhatsApp wrapper (only remaining AWS service)
cron/                   # attendanceCron, subscriptionCron, subscriptionReminderCron, whatsappQueueProcessor, notificationDueDateCron, notificationCleanupCron
utils/                  # timezoneHelper, auditLogger, googleMaps, phoneFormatter
scripts/                # setup-database, seed-super-admin, seed-test-user, verify-staging, etc.
template/               # Email HTML templates, PDF templates
```

### Architecture highlights

- **Multi-tenant isolation** — Lab tenancy via `lab_id` FK on most models (`extractLabIdFromRequest()`); clinic tenancy via `clinic_id` with a `clinic_admin` JWT (`{ user_id, email, user_type, clinic_ids }`) and the `X-Clinic-ID` header.
- **Auth & RBAC** — 24h access token + 10d refresh token. Lab roles: admin, technician, stock_technician, department_head, delivery_agent, receptionist. Super admin roles (separate middleware): super_admin, viewer, support_agent, sales_rep.
- **Controller pattern** — `extractLabIdFromRequest()` is called inline in every controller (not set by middleware); all queries scoped by `lab_id`; all deletes are paranoid soft-deletes.
- **File upload (GCS signed URLs)** — request a v4 write signed URL (15-min expiry) → frontend PUTs directly to GCS (bypassing Cloud Run) → confirm-upload creates the DB record. Downloads use v4 read URLs (1-hour expiry), RBAC-protected.
- **Event-driven email** — `events/emailEmitter.js` → `emailListeners.js` (10 listeners) → `emailTemplates.js` (10 templates). Controllers only emit events; every send is logged in `EmailLog`.
- **Razorpay webhook** — `POST /subscription-payment-history/webhook` registered before `express.json()` for raw-body access; HMAC-SHA256 verification against the `x-razorpay-signature` header. Razorpay client has a null-guard so local dev runs without keys.
- **DB connection** — `config/database.js` supports Unix socket (Cloud SQL Auth Proxy), TCP+SSL (non-dev), and standard TCP (dev). Pool: max 10, min 2, acquire 60s, idle 10s; retry max 3. Cloud SQL instance `epiklab-prod:us-central1:epiklab-staging` shared by staging and production.

### March 2026 additions

- **Timezone awareness** — `timezone` column on labs (IANA, default `America/New_York`); `utils/timezoneHelper.js` provides cached lab-timezone lookup and date-boundary helpers; date filters use lab-local boundaries converted to UTC.
- **Currency** — `currency` column on labs (default `USD`; supports USD, INR, EUR, GBP, CAD, AUD).
- **Tax framework** — configurable per-lab tax/registration fields; `TAX_DEFAULTS` in `enum.js` maps country codes (US, IN, GB, AU, CA) to tax labels/rates/IDs and tooth-numbering system (`universal_ada` vs `fdi`); per-invoice tax tracking.
- **Multi-lab support** — users can belong to multiple labs via `user_permissions`; JWT carries `lab_ids[]` and a per-lab `token_versions` map; the `X-Lab-ID` header selects the active lab.
- **WhatsApp integration** — models `whatsappConfig`, `whatsappContact`, `whatsappTemplate`; `whatsappController.js`; `events/whatsappEmitter.js` + `whatsappListeners.js`; `cron/whatsappQueueProcessor.js`.
- **Super Admin Panel** — admin routes/controllers (10 each), `authenticateSuperAdmin`, coupons, impersonation (`ImpersonationSession`, short-lived JWT logged to `AdminAuditLog`), audit logging via `utils/auditLogger.js`, and a lab map.

### Setup & commands

```bash
# Development
npm run dev                  # nodemon with NODE_ENV=development
npm test                     # Jest (note: no test suite — exits "no test specified")

# Migrations
npm run migrate:dev | migrate:stage | migrate:prod
npm run migrate:status:dev   # check status
npm run migrate:undo:dev     # rollback last (dev only)

# Seeding
npm run setup:db | setup:db:prod

# Production (PM2)
npm run stage | prod
```

Windows dev startup: `set NODE_ENV=development && npm run dev` (backend runs at `http://localhost:3000`).

Adding a feature: create a timestamp-prefixed migration → model (`paranoid: true`) → controller (Joi) → routes → register in `app.js` after `authenticateToken` → add constants to `enum.js`.

### Deployment

Push to `staging` → GitHub Actions → Docker build → Artifact Registry → Cloud Run (staging). Push to `main` → production. GCP project `epiklab-prod`, region `us-central1`. Dockerfile: `node:20-alpine` + Chromium + `dumb-init`. Secrets in GCP Secret Manager with `_stage` / `_production` suffix. Promote via the `promote.yml` workflow (type PROMOTE; ~3 minutes).

> Migrations are NOT auto-run on deploy — run `npm run migrate:stage` / `migrate:prod` manually after adding migrations, or missing columns will crash all Sequelize queries on the affected model.

### Key gotchas

- **Stripe is NOT used** — Razorpay is the sole payment gateway; ignore any `@stripe/*` packages.
- **All files use GCS** — AWS S3 was removed in Mar 2026; only SNS (SMS) remains on AWS.
- **CRLF line endings** — files use Windows CRLF; `\n`-based string replacements fail silently.
- **Case-sensitive requires on Linux** — match exact filename case (e.g., `models/lab.js` → `require('../models/lab')`); wrong case crashes on Cloud Run.
- **Admin token key** — admin JWT is stored as `adminAuthToken` (not `authToken`); the wrong key causes silent 401 loops.
- **Login branching** — `auth.controller.js` login branches by `user.user_type` (clinic admins get a multi-clinic JWT, lab users a standard lab JWT). Register also returns a JWT so the frontend keeps auth state without a separate login.
- **UserPermission vs User** — `role` and `department_id` live on `UserPermission`, not `User`; querying `User` for them silently returns empty.
- **GCS signed URLs** — do not include `extensionHeaders` in v4 write URLs (browser header ordering causes `SignatureDoesNotMatch`).

> TODO(owner): credential redacted — staging test credentials in the source are omitted here; store all account/password values in the secrets manager.

## Frontend (epiklab-frontend)

### Stack

- **Framework/Build**: React 18 + TypeScript 5.6, Vite 5
- **Styling**: Tailwind CSS 3 + Radix UI primitives (shadcn/ui in `components/ui/`)
- **State**: Redux (legacy `createStore` + redux-thunk) + React Context (Auth, Admin, Lab) + React Query
- **Routing**: Wouter; **HTTP**: Axios with interceptors (`lib/axiosInstance.ts`)
- **Forms**: React Hook Form + Zod; **Animation**: Framer Motion + GSAP (Epikloader); **Icons**: Lucide React
- **Payments**: Razorpay; **Analytics**: PostHog (conditional via `VITE_POSTHOG_KEY`)
- **Container**: Docker → nginx → Google Cloud Run

### Path aliases

`@/` → `src/`, `@shared/` → `src/shared/`, `@assets/` → `src/assets/` (in `vite.config.ts` and `tsconfig.json`).

### Architecture highlights

- **Three-router structure** (`App.tsx`) — AdminRouter (`/admin/*`, separate auth context); AppRouter (main dashboard, guarded by `ProtectedRoute` + `RoleBasedRoute`); OnboardingRouter (`/signup-onboarding`).
- **State (three layers)** — Redux (61 slices; pattern `apis → actions → reducers`, ~220 action types); React Context (`AuthContext`, `AdminAuthContext`, `LabContext`); React Query in newer hooks.
- **API layer** — `API/API.js` wraps Axios; `lib/axiosInstance.ts` auto-injects `Authorization: Bearer {token}` from `localStorage.authToken` and `X-Lab-ID` from `localStorage.active_lab_id`; response interceptor auto-logs-out on 401/403/422; `lib/adminAxiosInstance.ts` is a separate instance for `/admin/*`.
- **File upload** — `lib/order-attachments-api.ts` does the GCS signed-URL flow (request URL → XHR PUT to GCS with progress → confirm).
- **Super Admin Panel** — 14 pages in `pages/admin/` (login, dashboard, labs, lab-detail, users, subscriptions, orders, shipments, trials, activity, invoices, analytics, coupons, maps), wired in the AdminRouter; uses `adminAxiosInstance` with the `adminAuthToken` key.
- **Clinic Portal** — clinic-facing portal with its own Redux state and components; clinic admins authenticate via a separate JWT with `clinic_ids` and the `X-Clinic-ID` header.

### March 2026 additions

- **Notification system** — `workflow-notification.tsx` + `lib/notifications.ts` (React Query polling: 30s unread count, 60s list).
- **Timezone, tax & registration** — `useLabProfile` exposes timezone; `LabSettingsForm.tsx` has timezone, tax/compliance, and registration cards; tooth-numbering dropdown (Universal ADA vs FDI); invoices use `lab.tax_label`.
- **Multi-lab switcher** — `components/ui/lab-switcher.tsx`; `AuthContext` exposes `labs`, `activeLabId`, `switchLab()`; switching reloads with the new JWT + `active_lab_id`.
- **Epikloader** — GSAP-powered animated logo loader (`components/ui/epikloader/`).
- **Status labels** — `src/lib/status-labels.ts` maps raw enum values to human-readable labels via `getStatusLabel()`.

### Setup & commands

```bash
npm run dev        # Vite dev server at http://localhost:4000
npm run build      # Production build → dist/
npm run check      # TypeScript type checking
npm run build:css  # PostCSS compile (Tailwind)
```

The backend must be running at `http://localhost:3000` first.

Adding a feature: action types (`actionTypes.js`) → API wrapper → action creator + thunk → reducer → register in `rootReducer.js` → page component → UI components → route in `App.tsx` (with role guard if needed).

### Deployment

Push to `staging` / `main` → GitHub Actions → Docker build (`VITE_API_URL` baked in) → nginx alpine container (port 8080, SPA fallback, gzip, security headers, 1-year static cache) → Cloud Run. GCP project `epiklab-prod`, region `us-central1`. Promote via `promote.yml` (type PROMOTE; ~3 minutes).

### Key gotchas

- **No hardcoded ₹ or Indian defaults** — currency display must use `getCurrencySymbol()` / `fmtCurrency()`; placeholders must be locale-neutral.
- **Stripe is NOT used** — Razorpay is the sole gateway; `@stripe/*` packages have no implementation.
- **Supabase env vars are vestigial** — `VITE_SUPABASE_URL` / `VITE_SUPABASE_KEY` are empty and unused (storage moved to GCS).
- **Admin token key** — admin JWT lives in `localStorage.adminAuthToken` (not `authToken`).
- **PostHog imports** — static import in Redux actions; dynamic import in pages/components to keep bundles lean.
- **`tsc --noEmit` is authoritative** — Vite can cache stale JSX parse errors; `tsc` has ~80 pre-existing errors, so validate only your changed files.
- **Wouter** — no built-in `Navigate`; import `Redirect as Navigate`.

### Environment variables

All browser-exposed vars are `VITE_`-prefixed: `VITE_API_URL`, `VITE_NODE_ENV`, `VITE_GOOGLE_API_KEY` (passed as a Docker build-time ARG), `VITE_RAZORPAY_KEY_ID` (injected from Secret Manager at build), `VITE_POSTHOG_KEY` (optional).

> Do not commit a live Razorpay key to `.env` — it is injected from GCP Secret Manager (`RAZORPAY_KEY_ID_stage` / `_production`) at Docker build time.

## Shared context

- Multi-tenant SaaS: each lab isolated by `lab_id` (from the JWT in `AuthContext`).
- Default currency USD; 6 supported (USD, INR, EUR, GBP, CAD, AUD). Mobile-first design for technicians on tablets/phones.
- Domain: epiklab.ai + www.epiklab.ai (Hostinger DNS → Cloud Run; apex via A records).
- E2E: frontend uses Playwright (`playwright.config.ts`, `.env.test`); backend has no E2E suite — use `node scripts/verify-staging.js` (13-point API check) instead.

> TODO(owner): credential redacted — any test/login credentials, tokens, and connection strings from the source CLAUDE files are omitted; store them in the secrets manager.
