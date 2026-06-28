---
title: "EpikLab Technical Specification & Database Schema"
sidebar_label: "EpikLab Tech Spec & Schema"
last_update:
  date: 2026-03-09
  author: KB import
---

# EpikLab Technical Specification & Database Schema

*Source: 2026-03-09_EpikLab-Technical-Specification-and-Schema.pdf · Last edited: 2026-03-09*

Production: `epiklab.ai` | API: `api.epiklab.ai`. EpikLab is a multi-tenant B2B SaaS platform for dental laboratories providing order management, workflow tracking, shipment logistics, client/doctor management, subscription billing, and a super admin panel.

## 1. Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 18 + TypeScript 5.6, Vite 5, Tailwind CSS 3, shadcn/ui, Wouter, Redux + React Query |
| Backend | Node.js 20, Express 5.1, Sequelize 6, MySQL (Cloud SQL), JWT auth, Joi validation |
| Infrastructure | Google Cloud Run, GCS (signed URLs), AWS S3/SES/SNS, Docker, GitHub Actions CI/CD |
| Payments | Razorpay (HMAC-SHA256 webhook verification) |
| Monitoring | PostHog analytics, Admin Audit Logs, Email delivery logs |

## 2. System architecture

| Layer | Details |
|---|---|
| Client Layer | React SPA (Vite) → nginx → Cloud Run. Admin Panel at `/admin/*` (separate auth context). Clinic Portal: separate JWT with `clinic_ids`. |
| API Layer | Express.js REST API → Cloud Run. JWT auth middleware → Joi validation → Sequelize ORM. 39 route files, 40 controllers, 35 models. |
| Data Layer | MySQL 8 on Google Cloud SQL (Unix socket from Cloud Run). Pool: max 10, min 2, acquire 60s, idle 10s. Soft-delete (paranoid) on all tables. |
| Storage | GCS for order attachments (direct-to-cloud signed URL upload); AWS S3 for lab logos and warranty PDFs; AWS SES for transactional email; AWS SNS for SMS/WhatsApp. |
| Payments | Razorpay subscriptions + webhooks. Webhook route registered before `express.json()` for raw-body HMAC. |
| CI/CD | GitHub Actions: `staging` branch → Cloud Run staging; `main` branch → Cloud Run production; manual PROMOTE promotion workflow. |

> Note: The backend codebase guide (see [EpikLab Codebases](/engineering/epiklab-codebases)) records that AWS S3 was removed in March 2026 and all file storage moved to GCS, leaving SNS as the only remaining AWS service. The figures above reflect the Tech Spec as written.

### Multi-tenant isolation

- **Lab tenancy**: Most models have a `lab_id` FK. JWT contains `lab_id`. `extractLabIdFromRequest()` scopes all queries.
- **Clinic tenancy**: Clinic models use `clinic_id`. The `X-Clinic-ID` header is validated against the JWT `clinic_ids` array.
- **Super Admin**: Separate JWT (`adminAuthToken`), no `lab_id`. `authenticateSuperAdmin` middleware. Can impersonate any tenant.

```mermaid
flowchart LR
  SPA[React SPA / Vite] --> NGINX[nginx]
  NGINX --> API[Express API on Cloud Run]
  API --> AUTH[JWT auth middleware]
  AUTH --> JOI[Joi validation]
  JOI --> ORM[Sequelize ORM]
  ORM --> DB[(MySQL 8 / Cloud SQL)]
  API --> GCS[(GCS attachments)]
  API --> AWS[AWS S3 / SES / SNS]
  API --> RZP[Razorpay]
```

## 3. Backend architecture

| Path | Purpose |
|---|---|
| app.js | Entry point: middleware stack, route registration, error handler |
| config/database.js | Sequelize instance (MySQL, pool config, Unix socket / TCP+SSL) |
| models/ (35 files) | Sequelize models, paranoid soft-delete, CHAR(36) UUIDs |
| controllers/ (40 files) | Business logic + Joi validation per endpoint |
| routes/ (39 files) | Lab-scoped + admin/ (9) + clinic (2) route files |
| middleware/ | auth.middleware.js (JWT verify), admin.middleware.js (super admin), auth.controller.js (login/register/refresh) |
| migrations/ (45 files) | Sequelize migrations (timestamp-prefixed, all applied) |
| enum.js | 33 enums — single source of truth for all constants |
| cron/ (3 files) | attendanceCron, subscriptionCron, subscriptionReminderCron |
| events/ | emailEmitter.js → emailListeners.js (10) → emailTemplates.js (10) |
| gcs_handler/ | GCS signed URL generation (order attachments) |
| aws_handler/ | S3 (logos/PDFs), SES (email), SNS (SMS/WhatsApp) |
| scripts/ | DB seeding, super admin setup, staging verification |
| template/ | Email HTML templates, PDF templates (Puppeteer) |

**Controller pattern**

```js
const lab_id = req.lab_id; // from auth middleware
const schema = Joi.object({ /* ... */ });
const { error, value } = schema.validate(req.body);
// All DB queries include: where: { id, lab_id }
// All deletes are paranoid (soft-delete via deleted_at)
```

**Event-driven email system**: `emailEmitter.js` (EventEmitter) → `emailListeners.js` → `emailTemplates.js`. Controllers only emit events — they never send email directly. SMTP via Nodemailer over Google Workspace (`smtp.gmail.com:465`). Every send attempt is logged in the `EmailLog` model.

## 4. Frontend architecture

| Aspect | Details |
|---|---|
| Framework | React 18 + TypeScript 5.6, Vite 5 |
| Styling | Tailwind CSS 3 + Radix UI (shadcn/ui) |
| State Mgmt | Redux (61 slices, legacy createStore) + React Context (Auth, Admin, Lab) + React Query |
| Routing | Wouter — 3 routers: AdminRouter (`/admin/*`), AppRouter (main), OnboardingRouter |
| HTTP | Axios with interceptors; separate `adminAxiosInstance` for `/admin/*` |
| Forms | React Hook Form + Zod |
| Animation | Framer Motion |
| Analytics | PostHog (conditional init via `VITE_POSTHOG_KEY`) |
| Payments | Razorpay checkout |

**Three-router structure** (`App.tsx`): AdminRouter (13 pages, separate `AdminAuthContext`, `adminAxiosInstance`); AppRouter (`ProtectedRoute` + `RoleBasedRoute` guards); OnboardingRouter (`/signup-onboarding`).

**Redux pattern**: `Redux/actions/actionTypes.js` (~220 types, `DOMAIN_ACTION_START/SUCCESS/FAILURE`) → `Redux/apis/{domain}/{api}.js` → `Redux/actions/{domain}/{action}.js` → `Redux/reducers/{domain}/{reducer}.js`.

**Super Admin Panel pages (13)**: admin-login, admin-dashboard, admin-labs, admin-lab-detail, admin-users, admin-subscriptions, admin-orders, admin-shipments, admin-trials, admin-activity, admin-invoices, admin-analytics, admin-coupons.

## 5. Database schema — core tables (20)

All tables use CHAR(36) UUID primary keys, paranoid soft-delete (`deleted_at`), `utf8mb4` collation, and the InnoDB engine.

### 5.1 subscriptions
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| plan | ENUM | basic, standard, premium, trial |
| status | ENUM | active, inactive, cancelled, suspended |
| price | DECIMAL(10,2) | Monthly price in INR |
| max_users | INTEGER | User limit per plan |
| features | JSON | Feature flags |
| created_at / updated_at / deleted_at | DATETIME | Timestamps |

### 5.2 labs
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| name | VARCHAR(255) | Lab name |
| logo_url | VARCHAR(500) | S3 logo URL |
| email / phone | VARCHAR | Contact info |
| address / city / state / pincode | VARCHAR | Location fields |
| subscription_id | CHAR(36) | FK → subscriptions |
| created_at / updated_at / deleted_at | DATETIME | Timestamps |

### 5.3 users
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| first_name / last_name | VARCHAR | User name |
| email | VARCHAR(255) | UNIQUE, login credential |
| password | VARCHAR(255) | bcrypt hash |
| lab_id | CHAR(36) | FK → labs (null for super admins) |
| status | ENUM | active, inactive, stand_by |
| user_type | VARCHAR | lab_user or clinic_admin |
| token_version | INTEGER | For force logout (bump to invalidate) |
| created_at / updated_at / deleted_at | DATETIME | Timestamps |

### 5.4 departments
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| name | VARCHAR(255) | Department name |
| lab_id | CHAR(36) | FK → labs |

### 5.5 product_categories
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| name | VARCHAR(255) | Category name |
| lab_id | CHAR(36) | FK → labs |

### 5.6 products
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| name | VARCHAR(255) | Product name |
| lab_id | CHAR(36) | FK → labs |
| product_category_id | CHAR(36) | FK → product_categories |
| price | DECIMAL(10,2) | Unit price |
| preparation_hours | INTEGER | Production time in hours |
| warranty_days_count | INTEGER | Warranty period |

### 5.7 clients
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| name / email | VARCHAR | Client info |
| lab_id | CHAR(36) | FK → labs |
| address / city / state / pincode | VARCHAR | Location |
| latitude / longitude | DECIMAL | Geocoordinates |
| delivery_method | VARCHAR | Delivery preference |

### 5.8 doctors
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| name | VARCHAR(255) | Doctor name |
| specialization | VARCHAR | Dental specialization |
| lab_id | CHAR(36) | FK → labs |

### 5.9 orders (core entity)
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| client_id | CHAR(36) | FK → clients |
| doctor_id | CHAR(36) | FK → doctors |
| lab_id | CHAR(36) | FK → labs |
| patient_name | VARCHAR | Patient identifier |
| due_date | DATE | Expected completion |
| priority | ENUM | normal, urgent, rush |
| status | ENUM | 18 statuses (see enums) |
| work_type | VARCHAR | Type of dental work |

### 5.10 order_items
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| order_id | CHAR(36) | FK → orders |
| lab_id | CHAR(36) | FK → labs |
| product_id | CHAR(36) | FK → products |
| teeth_numbers | JSON | FDI tooth numbering array |
| shade_detail | VARCHAR | Shade specification |
| department_id | CHAR(36) | FK → departments |

### 5.11 shipments
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| lab_id / client_id / order_id | CHAR(36) | Foreign keys |
| carrier | VARCHAR | Shipping carrier name |
| status | ENUM | 8 statuses (pending → delivered) |
| tracking_url | VARCHAR(500) | External tracking link |

### 5.12 workflows
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| order_id / order_item_id | CHAR(36) | FK → orders, order_items |
| assigned_to | CHAR(36) | FK → users |
| department_id | CHAR(36) | FK → departments |
| status | ENUM | 11 statuses (pending → completed) |

### 5.13 workflow_histories
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| workflow_id / order_id | CHAR(36) | Foreign keys |
| assigned_to / department_id | CHAR(36) | Previous assignment |
| status | ENUM | Status at time of change |

### 5.14 user_permissions (RBAC)
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| user_id | CHAR(36) | FK → users |
| role | ENUM | technician, admin, stock_technician, department_head, delivery_agent, receptionist, super_admin, viewer, support_agent, sales_rep |

### 5.15 user_verifications
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| user_id | CHAR(36) | FK → users |
| verification_type | ENUM | email, phone, password_reset |
| code / token | VARCHAR | Verification code or JWT token |
| expires_at | DATETIME | Token expiry |

### 5.16 admin_setup_progress
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| admin_id | CHAR(36) | FK → users |
| current_stage / next_stage | VARCHAR | Wizard progress |
| status | VARCHAR | Completion status |

### 5.17 admin_audit_logs
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| admin_user_id | CHAR(36) | FK → users |
| action | VARCHAR | Action type (e.g., tenant.impersonate) |
| entity_type / entity_id | VARCHAR | Target entity |
| details | JSON | Full action payload |
| ip_address | VARCHAR | Client IP |

### 5.18 lab_expenses
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| category | VARCHAR | Expense category |
| lab_id | CHAR(36) | FK → labs |
| amount | DECIMAL(10,2) | Expense amount |
| expense_date | DATE | Date of expense |

### 5.19 comments
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| workflow_id / department_id | CHAR(36) | Context references |
| user_id / lab_id | CHAR(36) | Author and tenant |
| comment | TEXT | Comment body |

### 5.20 department_user_rel
| Column | Type | Notes |
|---|---|---|
| id | CHAR(36) | PK, UUID |
| department_id | CHAR(36) | FK → departments |
| user_id | CHAR(36) | FK → users |
| lab_id | CHAR(36) | FK → labs |

## 6. Migration-added tables

45 Sequelize migrations have been applied. Key additional tables beyond the 20 core tables:

| Table | Description |
|---|---|
| subscribed_labs | Active lab subscription instances with start/end dates, payment status, Razorpay IDs |
| attendance | Daily staff attendance (auto-marked by cron), check-in/out times |
| invoices | Generated invoices with PDF generation (Puppeteer) |
| clinics | Partner dental clinics (separate from lab clients) |
| clinic_users | Clinic admin users with multi-clinic access |
| clinic_labs | Many-to-many: clinics ↔ labs with invite/acceptance flow |
| email_logs | All sent emails with status, template name, recipient, error details |
| subscription_payment_history | Razorpay payment records linked to subscribed_labs, includes coupon info |
| order_attachments | GCS file references for order documents (signed URL upload flow) |
| product_warranty_cards | Generated warranty PDF records (S3 storage) |
| impersonation_sessions | Super admin impersonation audit records (new Mar 2026) |
| coupons | Discount coupon codes for subscription payments (new Mar 2026) |

## 7. Super Admin Panel — new DB models

### 7.1 Coupon
| Column | Type | Notes |
|---|---|---|
| id | UUID | PK, default UUIDV4 |
| code | STRING(50) | UNIQUE, NOT NULL, uppercase |
| description | TEXT | Nullable |
| discount_type | ENUM | 'percentage' \| 'amount' |
| discount_value | DECIMAL(10,2) | NOT NULL |
| max_uses | INTEGER | Nullable (null = unlimited) |
| used_count | INTEGER | Default 0 |
| min_order_value | DECIMAL(10,2) | Nullable |
| applicable_plans | JSON | Array of plan names, nullable |
| valid_from | DATE | NOT NULL |
| valid_until | DATE | Nullable (null = no expiry) |
| is_active | BOOLEAN | Default true |
| created_by | UUID | FK → users |
| created_at / updated_at / deleted_at | TIMESTAMP | Paranoid soft-delete |

Indexes: `code` (unique), `is_active`, `valid_from`, `valid_until`.

### 7.2 ImpersonationSession
| Column | Type | Notes |
|---|---|---|
| id | UUID | PK |
| admin_user_id | UUID | FK → users (admin who impersonated) |
| tenant_type | ENUM | 'lab' \| 'clinic' |
| tenant_id | UUID | Lab or clinic being impersonated |
| impersonated_user_id | UUID | FK → users (target user) |
| reason | TEXT | Optional justification |
| token_expires_at | DATETIME | 1-hour JWT expiry |
| ended_at | DATETIME | When impersonation ended |
| created_at / updated_at | TIMESTAMP | Timestamps |

### 7.3 Lab — new field

`token_invalidated_at` (DATE, nullable): added for Force Logout. The auth middleware compares the JWT `iat` against this timestamp — if `iat < token_invalidated_at`, the token is rejected.

## 8. API routes

Route registration order in `app.js`: public routes (no auth) → auth routes → super-admin routes → lab-scoped routes.

### 8.1 Lab-scoped routes (require `authenticateToken`)

| Domain | Base Path | Description |
|---|---|---|
| orders | /orders | CRUD, status transitions, file attachments |
| order-items | /order-items | Line item CRUD within orders |
| order-attachments | /order-attachments | GCS signed URL upload/download |
| clients | /clients | Dental clinic client management |
| doctors | /doctors | Doctor CRUD per lab |
| products | /products | Product catalog management |
| product-categories | /product-categories | Category groupings |
| departments | /departments | Department CRUD |
| workflows | /workflows | Task assignment and status transitions |
| shipments | /shipments | Delivery tracking CRUD |
| team | /team | User/staff management within lab |
| attendance | /attendance | Staff attendance records |
| invoices | /invoices | Invoice generation (Puppeteer PDF) |
| lab-expenses | /lab-expenses | Expense tracking |
| comments | /comments | Threaded notes on workflows |
| settings | /settings | Lab settings and preferences |
| subscriptions | /subscriptions | Lab subscription management |
| subscription-payment | /subscription-payment-history | Razorpay payment records |
| coupons | /coupons | Coupon validation (lab user facing) |
| clinics | /clinics | Lab-scoped clinic management |
| dashboard | /dashboard | Dashboard aggregation endpoints |
| reports | /reports | Reporting and analytics |

### 8.2 Auth routes (public)

| Method | Path | Description |
|---|---|---|
| POST | /login | Email + password → JWT (branches by user_type) |
| POST | /register | New lab admin registration |
| POST | /refresh-token | Rotate access token using refresh token |
| POST | /forgot-password | Send password reset email |
| POST | /reset-password | Consume reset token + set new password |
| POST | /clinic/auth/register-admin | Clinic admin registration (consumes invite JWT) |

### 8.3 Super Admin Panel routes

All require `authenticateSuperAdmin`. Admin JWT stored as `adminAuthToken` (separate from lab `authToken`).

*Existing admin routes (9 route files)*

| Methods | Path | Description |
|---|---|---|
| GET/POST/PATCH/DELETE | /admin/labs | Lab CRUD, search, filters |
| GET | /admin/labs/:labId | Detailed lab info with subscription |
| GET/POST/PATCH/DELETE | /admin/users | Admin user management |
| GET | /admin/subscriptions/* | Subscription queries + plan changes |
| GET | /admin/orders | Cross-tenant order listing |
| GET | /admin/shipments | Cross-tenant shipment listing |
| GET | /admin/trials | Trial funnel pipeline data |
| GET | /admin/activity/* | Email logs, login activity |
| GET/POST | /admin/invoices | Invoice CRUD + email sending |

*New admin routes (Mar 2026 expansion)*

| Method | Path | Description | Guard |
|---|---|---|---|
| POST | /admin/impersonate | Short-lived JWT for tenant impersonation | super_admin |
| PATCH | /admin/labs/:labId/suspend | Toggle tenant suspension | super_admin |
| POST | /admin/labs/:labId/force-logout | Invalidate all sessions for a lab | super_admin |
| PATCH | /admin/subs/labs/:labId/override-dates | Override subscription end date | super_admin |
| GET | /admin/labs/:labId/payment-history | Razorpay payment log for a lab | any admin |
| GET | /admin/analytics/revenue | MRR, ARR, churn rate, revenue by plan | any admin |
| GET | /admin/analytics/order-velocity | 7-day rolling order volume + top labs | any admin |
| GET | /admin/analytics/stale-accounts | Tenants with no activity in 72+ hours | any admin |
| GET | /admin/activity/emails/stats | Email delivery stats by template | any admin |
| GET | /admin/audit-logs | Paginated admin audit trail | any admin |
| GET | /admin/coupons | List all coupons with search/filter | any admin |
| POST | /admin/coupons | Create new coupon code | super_admin |
| PATCH | /admin/coupons/:couponId | Update coupon (partial) | super_admin |
| DELETE | /admin/coupons/:couponId | Soft-delete coupon | super_admin |

*New controller files*: `adminImpersonationController.js` (impersonateTenant, suspendLab, forceLogoutLab); `adminAnalyticsController.js` (getRevenueAnalytics, getOrderVelocity, getStaleAccounts); `adminAuditController.js` (getAuditLogs, getEmailDeliveryStats); `adminCouponController.js` (listCoupons, createCoupon, updateCoupon, deleteCoupon); `couponController.js` (public validateCoupon).

## 9. Authentication & authorization

### JWT token structure

| Token Type | Expiry | Payload |
|---|---|---|
| Access Token | 24 hours | `{ id, email, lab_id, user_permissions, user_type }` |
| Refresh Token | 10 days | `{ id, email, token_version }` |
| Admin Token | 24 hours | `{ id, email, role }` — stored as `adminAuthToken` |
| Impersonation Token | 1 hour | `{ id, email, lab_id, user_permissions, impersonated_by: { admin_id, admin_email, admin_role } }` |
| Clinic Admin Token | 24 hours | `{ user_id, email, user_type: 'clinic_admin', clinic_ids }` |

### Role-based access control

| Role | Scope | Permissions |
|---|---|---|
| admin | Lab | Full lab management, user CRUD, settings |
| technician | Lab | Workflow tasks, order viewing |
| stock_technician | Lab | Inventory and product management |
| department_head | Lab | Department-scoped workflow management |
| delivery_agent | Lab | Shipment management |
| receptionist | Lab | Order intake, client communication |
| super_admin | Platform | Full platform access, impersonation, billing overrides |
| viewer | Platform | Read-only admin panel access |
| support_agent | Platform | Customer support operations |
| sales_rep | Platform | Sales pipeline and trial management |
| clinic_admin | Clinic | Multi-clinic portal access |

**Auth middleware chain**: `authenticateToken` (verify JWT, extract `lab_id`, check `token_version`); `extractLabIdFromRequest(req, res, [roles])` (extract + validate role); `authenticateSuperAdmin` (verify admin JWT, check role); `extractClinicIdFromRequest(req)` (read `X-Clinic-ID`, validate against JWT).

## 10. Enum constants reference

Single source of truth in `enum.js` (33 enums).

| Enum | Values |
|---|---|
| ORDER_STATUS | pending, approved, in_production, quality_check, ready, dispatched, delivered, cancelled, on_hold, rework, rejected, returned, partially_delivered, awaiting_approval, awaiting_payment, draft, archived, completed |
| SHIPMENT_STATUS | pending, picked_up, in_transit, out_for_delivery, delivered, failed, returned, cancelled |
| WORKFLOW_STATUS | pending, in_progress, completed, on_hold, cancelled, transferred, rework, quality_check, approved, rejected, awaiting_material |
| USER_ROLE | technician, admin, stock_technician, department_head, delivery_agent, receptionist, super_admin, viewer, support_agent, sales_rep |
| SUBSCRIPTION_PLAN | basic, standard, premium, trial |
| SUBSCRIPTION_STATUS | active, inactive, cancelled, suspended, expired |
| USER_TYPE | lab_user, clinic_admin |
| CLINIC_USER_ROLE | clinic_admin, clinic_staff |
| CLINIC_LAB_STATUS | pending, active, inactive, rejected |
| DISCOUNT_TYPE | percentage, amount |
| TENANT_TYPE | lab, clinic |
| VERIFICATION_TYPE | email, phone, password_reset |

**Coupon validation error codes**: `coupon_not_found`, `coupon_expired`, `coupon_not_active`, `coupon_usage_limit_reached`, `coupon_not_yet_valid`, `plan_not_applicable`, `below_min_amount`.

**Admin audit action types**: `tenant.impersonate`, `tenant.suspend` / `unsuspend`, `tenant.force_logout`, `subscription.update` / `change_plan`, `subscription.override_dates`, `coupon.create` / `update` / `delete`, `admin_user.create` / `update` / `delete`, `invoice.send_email`.

## 11. Deployment & infrastructure

### Google Cloud Platform

| Resource | Details |
|---|---|
| Project | epiklab-prod |
| Region | us-central1 (staging and production) |
| Cloud Run (Backend) | Node.js 20 + Chromium (Puppeteer) Docker container, dumb-init |
| Cloud Run (Frontend) | Vite build → nginx alpine container, port 8080, SPA fallback |
| Cloud SQL | MySQL 8, instance `epiklab-staging` (shared staging/prod) |
| DB Connection | Unix socket via Cloud SQL Auth Proxy sidecar |
| Secret Manager | All env vars with `_stage` / `_production` suffix |
| Cloud Storage (GCS) | Order attachment files (signed URL upload) |

**CI/CD pipeline**: Push to `staging` → Docker build → Artifact Registry → Cloud Run staging. Push to `main` → Docker build → Artifact Registry → Cloud Run production. Promotion is a manual workflow trigger (type PROMOTE), taking about 3 minutes.

**External services**: AWS S3 (lab logos, warranty PDFs), AWS SES (transactional email via Nodemailer), AWS SNS (SMS and WhatsApp), Razorpay (subscriptions + HMAC-SHA256 webhook), Google Maps (autocomplete, tenant maps), PostHog (frontend analytics), Interakt (WhatsApp business messaging), Hostinger (DNS for epiklab.ai → Cloud Run CNAME).

### Environment variables

Backend uses `.env.development` / `.env.stage` / `.env.production` (selected by `NODE_ENV`). Frontend uses the `VITE_` prefix.

| Variable | Purpose |
|---|---|
| DB_DATABASE, DB_USERNAME, DB_PASSWORD, DB_HOST, DB_PORT | MySQL connection |
| TOKEN_SECRET (min 64 chars) | JWT signing key |
| TOKEN_EXPIRY_IN_MILI_SECS (86400000) | 24h access token |
| REFRESH_TOKEN_EXPIRY_IN_MILI_SECS (864000000) | 10d refresh token |
| ALLOWED_ORIGIN | Comma-separated frontend URLs (CORS) |
| UI_BASE_URL | Frontend URL (email links, password reset) |
| GCS_BUCKET_NAME | GCS bucket for order attachments |
| RAZORPAY_KEY_ID, KEY_SECRET, WEBHOOK_SECRET | Payment gateway credentials |
| AWS_REGION, ACCESS_KEY_ID, SECRET_ACCESS_KEY | AWS services auth |
| VITE_API_URL | Backend URL for frontend |
| VITE_GOOGLE_API_KEY | Google Maps (baked in at Docker build time) |
| VITE_POSTHOG_KEY | PostHog analytics (optional) |

> All credential values (DB passwords, `TOKEN_SECRET`, Razorpay keys, AWS keys) are stored in GCP Secret Manager — never commit them to source.
