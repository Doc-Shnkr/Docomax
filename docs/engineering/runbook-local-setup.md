---
title: "Runbook — Local Setup & CloudFront Fix"
sidebar_label: "Runbook — Local Setup"
last_update:
  date: 2026-04-01
  author: KB import
---

# Runbook — Local Development Setup

*Source: LOCAL_SETUP.md (2026-02-26), CLOUDFRONT_FIX_REQUIRED.md (2026-02-28), Epikdoc pro claude setup.docx (2026-03-18), epikpro setup.docx (2026-04-01) · Last edited: 2026-04-01*

This runbook covers running the stacks locally and a CloudFront troubleshooting section. Two stacks are documented: **EpikLab** (Node.js + Supabase PostgreSQL) and **EpikDoc PRO** (Django + MySQL).

> **Secrets:** never commit credentials. All real DB passwords, API keys, and tokens are redacted below. Pull them from a teammate's machine or the team's secrets reference (`env.md`) and keep them in a git-ignored `.env`.

## A. EpikLab local stack — Frontend (Vite) + Backend (Node.js) → Supabase PostgreSQL

### Prerequisites

- Node.js 18+ ([nodejs.org](https://nodejs.org))
- npm 9+ (ships with Node)

### Step 1 — Add your Supabase DB password

In `EpikLab-Backend-main/.env.development`, replace the placeholder:

```
DB_PASSWORD=your_supabase_db_password_here
```

> TODO(owner): credential redacted — store the real Supabase DB password in a secrets manager (found in Supabase → Project Settings → Database → Connection string).

### Step 2 — Start the backend

```bash
cd "C:\Users\sanje\OneDrive\Desktop\Claude Code\Epiklabs\EpikLab-Backend-main"
# Dependencies already installed (node_modules exists)
NODE_ENV=development node app.js
```

Expected output:

```
Database connected successfully!
Server running on port 3000
```

**Troubleshooting:** on an SSL error, ensure `DB_DIALECT=postgres` is set in `.env.development`. On `Cannot find module 'pg'`, run `npm install pg pg-hstore`.

### Step 3 — Start the frontend

```bash
cd "C:\Users\sanje\OneDrive\Desktop\Claude Code\Epiklabs\epiklab-frontend-main"
npm install --legacy-peer-deps   # first time only, ~2 min
npm run dev
```

Open **http://localhost:4000**.

### Step 4 — Log in

Seeded admin credentials:

- **Email:** `admin@epiklab.com` (or whatever was seeded during migration)
- **Password:** > TODO(owner): credential redacted — default seeded password is in `models/user.js`; store securely.

### Project structure reference

```
Epiklabs/
├── EpikLab-Backend-main/          ← Node.js + Express + Sequelize (port 3000)
│   ├── .env.development           ← fill in DB_PASSWORD
│   ├── app.js                     ← entry point
│   ├── controllers/  models/  routes/
│   └── config/database.js         ← still says dialect: 'mysql' — fix needed
├── epiklab-frontend-main/         ← React + Vite + TypeScript (port 4000)
│   ├── .env                       ← VITE_API_URL=http://localhost:3000
│   └── src/ (pages, components, Redux, lib)
└── FEATURE-BACKLOG.md · Frontend-Integration-Issues-Report.md
```

### Apply backend fixes before features work

The [Frontend Integration Issues](/engineering/frontend-integration-issues) report lists the PostgreSQL fixes. The two most important to apply first:

```js
// Fix 1 — config/database.js (line 28)
dialect: process.env.DB_DIALECT || 'mysql',
dialectOptions: process.env.DB_DIALECT === 'postgres'
  ? { ssl: { require: true, rejectUnauthorized: false } }
  : { connectTimeout: 30000 },

// Fix 2 — controllers/orderController.js (line 306)
[Sequelize.literal('ABS(EXTRACT(EPOCH FROM (due_date - NOW())))'), 'DESC']
```

### Useful URLs

| URL | What it is |
|---|---|
| http://localhost:4000 | Frontend (Vite dev server) |
| http://localhost:3000 | Backend API |
| http://localhost:3000/subscription/list | Quick backend health check |
| https://lihfzbtvtmdffvpzruus.supabase.co | Supabase project |

## B. EpikDoc PRO local stack — Frontend + Django backend → MySQL

### Prerequisites

- Node.js (LTS) + npm
- Python 3.13 (`py -3.13`)
- MySQL 8.0 (DB `epikdoc_crm_local`, user `root`, port 3306)
- Git + GitHub access (PAT for private repos)

> TODO(owner): credential redacted — the local MySQL root password is in the source setup note; store it securely rather than in docs.

### Backend setup

```bash
cd "epikdoc-Backend V2/epikdoc-backend-api"
py -3.13 -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
# Shared models package (use a GitHub token, not committed)
pip install git+https://<GITHUB_TOKEN>@github.com/epikdocai/epikdoc-backend-common.git@Doc-v2
# Copy .env from env.md reference (DB creds, RAZORPAY, AWS, DJANGO_SECRET_KEY)
mysql -u root -p -e "CREATE DATABASE epikdoc_crm_local;"
venv\Scripts\python manage.py migrate
venv\Scripts\python manage.py seed_demo
venv\Scripts\python manage.py runserver 0.0.0.0:8000
```

> TODO(owner): credential redacted — DB credentials, Razorpay keys, AWS keys, and `DJANGO_SECRET_KEY` live in `env.md`/Secrets Manager, not in this doc.

### Frontend setup

```bash
cd EpikdocAI-Frontend
npm install
# .env keys:
#   REACT_APP_API_URL=            (empty — rsbuild proxy handles routing)
#   REACT_APP_PROXY_TARGET=http://localhost:8000
#   REACT_APP_RAZORPAY_KEY_ID=<test key>
#   REACT_APP_GOOGLE_MAPS_API_KEY=<key>
#   REACT_APP_SUBSCRIPTION_FEATURE_ENABLED=true
#   REACT_APP_FREE_TRIAL_DAYS=14
npm run dev
```

### Demo login

- URL: http://localhost:3000
- Phone: `+919999999999`
- Login type: `mobile_number`
- Password: > TODO(owner): credential redacted — demo password is in the source setup note; rotate/store securely.

### Key notes

- Frontend on branch `doc-v2`; backend on branch `Doc-v2`.
- Local dev uses the rsbuild proxy — `REACT_APP_API_URL` must be empty.
- AWS services (SES, SNS, S3) use staging credentials from `.env`.
- `seed_demo` exists only on the `Doc-v2` branch (removed from staging/prod).

## C. Troubleshooting — CloudFront serves HTML instead of JS

### The problem

Even with build configuration and S3 Content-Type headers fixed, CloudFront still routes `/assets/*.js` requests through the SPA router, returning `index.html` (MIME `text/html`) instead of the JavaScript files. This is because CloudFront's default behavior routes ALL requests (including `/assets/*.js`) to the SPA's `index.html` for client-side routing.

### Required fix — configure CloudFront behaviors

Serve `/assets/*` directly from S3 before falling through to the SPA.

1. **CloudFront Console** → the distribution for `labs-staging.epikdoc.ai`.
2. **Create a behavior for assets** (Behaviors → Create behavior):
   - Path pattern: `/assets/*`
   - Origin: the S3 bucket
   - Viewer protocol policy: Redirect HTTP to HTTPS
   - Allowed methods: GET, HEAD, OPTIONS
   - Cache policy: `CachingOptimized` (or custom, TTL 31536000 / 1 year; include `Origin` header if CORS needed)
   - **Precedence:** set a LOWER order number than the default `*` behavior (higher priority).
3. **Update the default behavior** (`*`):
   - Error pages: `403 → 200 → /index.html` and `404 → 200 → /index.html`
   - Cache policy: `CachingDisabled` for `index.html`
   - Precedence: higher order number than `/assets/*` (lower priority).
4. **Save and deploy** (5–15 minutes).
5. **Invalidate the cache:**

```bash
aws cloudfront create-invalidation \
  --distribution-id YOUR_DISTRIBUTION_ID \
  --paths "/*"
```

### Verification

```bash
# Asset should be JS:
curl -I https://labs-staging.epikdoc.ai/assets/reports-DCenE29h.js
# → Content-Type: application/javascript

# SPA route should be HTML:
curl -I https://labs-staging.epikdoc.ai/dashboard
# → Content-Type: text/html
```

Also confirm the browser console shows no MIME type errors and all JS modules load.

### Why build changes alone are not enough

Build changes ensure the correct Content-Type and file structure on S3, but CloudFront routing happens *before* S3, so it needs its own behavior configuration. The key rule: the `/assets/*` behavior must have **higher priority** (lower order number) than the default `*` behavior. A Lambda@Edge function is a possible (not recommended) temporary workaround.

## D. Documentation generation (Claude setup, reference)

The EpikDoc PRO Claude setup note specifies generating four documentation files from the live frontend + backend code:

- `01-File-Structure.md` — full directory tree (backend + frontend)
- `02-Feature-Architecture-Breakdown.md` — features with full-stack flow diagrams
- `03-Product-Requirements-Document.md` — PRD with acceptance criteria
- `04-Schema-Flow-Structure.md` — schema definitions, ER diagrams, API map, data flows, enums, indexes

Memory/skill reference paths from the setup note:

| Layer | File path |
|---|---|
| CLAUDE.md | `C:\Users\sanje\Documents\GitHub\CLAUDE.md` |
| MEMORY.md (index) | `C:\Users\sanje\.claude\projects\C--Users-sanje-Documents-GitHub\memory\MEMORY.md` |
| Project memory | `C:\Users\sanje\.claude\projects\C--Users-sanje-Documents-GitHub\memory\project_epikdocai.md` |
| Skill | `C:\Users\sanje\.claude\skills\epikdoc-architecture.md` |
