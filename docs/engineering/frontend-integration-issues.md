---
title: "Frontend Integration Issues — MySQL → PostgreSQL"
sidebar_label: "Frontend Integration Issues"
last_update:
  date: 2026-02-26
  author: KB import
---

# EpikLab Frontend Integration Report

*Source: Frontend-Integration-Issues-Report.md · Last edited: 2026-02-26*

**Scope:** Backend + frontend integration issues blocking the EpikLab MySQL → PostgreSQL (Supabase) migration.

## Executive summary

The frontend is largely **database-agnostic** — it communicates via REST API and never touches the database directly. However, the backend has **4 critical issues** that break API responses the frontend depends on, plus **2 frontend environment issues** to address before deployment.

## Critical issues (will break things)

### 1. Backend dialect hardcoded to MySQL

**Files:** `config/database.js` (line 28) and `config/config.js` (line 32). Both hardcode `dialect: 'mysql'`, so the backend cannot connect to Supabase PostgreSQL.

Fix `config/database.js` to choose the dialect dynamically and add SSL for Postgres:

```js
const isPostgres = process.env.DB_DIALECT === 'postgres' ||
                   (dbConfig.host && dbConfig.host.includes('supabase'));

const sequelize = new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, {
  host: dbConfig.host,
  port: dbConfig.port,
  dialect: isPostgres ? 'postgres' : 'mysql',
  logging: false,
  dialectOptions: isPostgres
    ? { ssl: { require: true, rejectUnauthorized: false } }
    : { connectTimeout: 30000 },
  pool: { max: 10, min: 2, acquire: 60000, idle: 10000 },
});
```

Fix `config/config.js` (in `loadEnvConfig`): change `dialect: 'mysql'` to `dialect: process.env.DB_DIALECT || 'mysql'`.

New `.env` variables required: `DB_DIALECT=postgres` and `DB_PORT=5432`.

### 2. MySQL-specific function `TIMESTAMPDIFF`

**File:** `controllers/orderController.js` (line ~306). `TIMESTAMPDIFF` is MySQL-only; PostgreSQL uses `EXTRACT(EPOCH FROM ...)`.

```js
// BEFORE
order: [[Sequelize.literal('ABS(TIMESTAMPDIFF(SECOND, due_date, NOW()))'), 'DESC']]
// AFTER
order: [[Sequelize.literal('ABS(EXTRACT(EPOCH FROM (due_date - NOW())))'), 'DESC']]
```

For dual-database support, guard on `process.env.DB_DIALECT === 'postgres'` and pick the expression accordingly.

### 3. MySQL-specific raw queries in `setup-database.js`

**File:** `scripts/setup-database.js` (lines 34 and 48).

```js
// Line 34 — SHOW TABLES (MySQL) → PostgreSQL:
const [results] = await db.sequelize.query(
  "SELECT tablename FROM pg_catalog.pg_tables WHERE schemaname = 'public';"
);

// Line 48 — INSERT IGNORE (MySQL) → PostgreSQL ON CONFLICT:
await db.sequelize.query(
  'INSERT INTO "SequelizeMeta" (name) VALUES ($1) ON CONFLICT (name) DO NOTHING',
  { bind: [file] }
);
```

PostgreSQL is case-sensitive for quoted identifiers — Sequelize creates `SequelizeMeta` with that exact casing, so the name must be quoted.

### 4. CORS missing `PUT` method

**File:** `app.js` (line ~31). Add `PUT` to the methods array (`['GET', 'POST', 'PUT', 'PATCH', 'DELETE']`). Pre-existing (not Postgres-related), but blocks any frontend feature using HTTP PUT.

## Frontend environment variables

The frontend reads two key variables from the `.env` pulled from AWS Secrets Manager during the build (`buildspec.yml`). Set them correctly per environment:

```bash
VITE_API_URL=https://your-backend-domain.com   # new backend deployment
VITE_NODE_ENV=PRODUCTION                        # or STAGING / DEVELOPMENT (controls Axios withCredentials)
VITE_SUPABASE_URL=https://lihfzbtvtmdffvpzruus.supabase.co
VITE_SUPABASE_KEY=your_supabase_anon_key
```

> **Supabase Storage note:** `src/lib/supabase-storage.ts` is currently mocked out — all upload/download operations are no-ops. Fine for now, but to enable file uploads (lab logos, etc.) it must be un-mocked and proper buckets with RLS policies configured.

## Low-priority issues (non-blocking)

- **`LabContext.tsx` token validation commented out** — `validateToken`'s body is commented out, so on refresh `LabContext` starts `loading: false`, `user: null`, relying on `AuthContext`/`localStorage`. Implement the validation (hit `/lab` or `/auth/me`) or consolidate auth state into `AuthContext`.
- **`useLabSettings` hook queries commented out** — `src/hooks/useLabSettings.ts` has its `queryFn` commented out, so `settings` is always `undefined` and components fall back to hardcoded defaults (GST 18%, currency INR). Wire it up once a `/lab/:id/settings` endpoint exists.

## Backend deployment environment checklist

```bash
# Database
DB_HOST=db.lihfzbtvtmdffvpzruus.supabase.co
DB_PORT=5432
DB_DATABASE=postgres
DB_USERNAME=postgres
DB_DIALECT=postgres          # NEW — required for the dialect fix
# App
NODE_ENV=production
TOKEN_EXPIRY_IN_MILI_SECS=7d
# CORS
ALLOWED_ORIGIN=https://your-frontend-domain.com,https://lab-staging.epikdoc.com
# AWS / S3 (logo presigned URLs)
AWS_REGION=your_region
S3_BUCKET_NAME=...
```

> Secrets (DB password, JWT/token secret, AWS access keys) are redacted here — store them in AWS Secrets Manager, not in source or docs.

## Summary checklist

| # | File | Issue | Severity | Fix |
|---|---|---|---|---|
| 1 | `config/database.js` | Dialect hardcoded to `mysql` | Critical | Read `DB_DIALECT` env var |
| 2 | `config/config.js` | Dialect hardcoded to `mysql` | Critical | Read `DB_DIALECT` env var |
| 3 | `controllers/orderController.js:306` | `TIMESTAMPDIFF` MySQL-only | Critical | Use `EXTRACT(EPOCH FROM ...)` |
| 4 | `scripts/setup-database.js:34` | `SHOW TABLES` MySQL-only | Medium | Use `pg_catalog.pg_tables` query |
| 5 | `scripts/setup-database.js:48` | `INSERT IGNORE` MySQL-only | Medium | Use `ON CONFLICT DO NOTHING` |
| 6 | `app.js:31` | CORS missing `PUT` | Medium | Add `PUT` to methods |
| 7 | Frontend `.env` | `VITE_API_URL` must update | Medium | Point to new backend URL |
| 8 | `LabContext.tsx` | Token validation commented out | Low | Implement or remove |
| 9 | `useLabSettings.ts` | Query function commented out | Low | Implement when endpoint ready |

## Quick fix order

1. Fix `config/database.js` (PostgreSQL dialect + SSL).
2. Fix `config/config.js` (read dialect from env).
3. Add `DB_DIALECT=postgres` to backend environment (Secrets Manager).
4. Fix `orderController.js` (`TIMESTAMPDIFF` → `EXTRACT(EPOCH FROM ...)`).
5. Update frontend `VITE_API_URL` in Secrets Manager.
6. Fix `setup-database.js` if re-running setup on PostgreSQL.
7. Fix CORS to add `PUT`.

After items 1–5, the frontend should be fully functional against the Supabase PostgreSQL backend.
