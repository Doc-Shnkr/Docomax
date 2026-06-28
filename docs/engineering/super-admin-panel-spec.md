---
title: "Super Admin Panel — Spec & API Contract"
sidebar_label: "Super Admin Panel Spec"
last_update:
  date: 2026-03-09
  author: KB import
---

# Super Admin Panel — Feature Spec & API Contract

*Source: SUPER_ADMIN_PANEL_SPEC.md · Last edited: 2026-03-09*

**Scope:** UI component hierarchy + JSON API payloads. No ORM/database implementation.
**Stack:** React 18 + TypeScript, shadcn/ui + Tailwind, Recharts, Wouter, `adminAxiosInstance`.
**Backend:** Express.js, Sequelize, MySQL, JWT auth, existing `auditLogger` utility.

For the product-facing requirements, see the [Super Admin Panel PRD](/prd/prd-super-admin-panel).

## 1. Tenant impersonation & access control

### 1A. "Log In As" (impersonation)

A button on every lab/clinic record generates a temporary JWT and opens the tenant dashboard in a new tab.

**Flow:** Admin clicks "Log In As" → confirmation dialog → `POST /admin/impersonate` → backend issues a short-lived (1-hour) JWT with the owner's identity + `impersonated_by` claim → response returns token + redirect URL → frontend opens `{APP_URL}/dashboard?impersonation_token={token}` in a new tab → the tenant dashboard stores it as `authToken` and shows an amber impersonation banner.

**`POST /admin/impersonate`** — request:

```json
{
  "tenant_type": "lab",
  "tenant_id": "uuid-of-lab",
  "reason": "Investigating support ticket #4521"
}
```

Response `200 OK` returns `token`, `expires_in: 3600`, `redirect_url`, and an `impersonated_user` object. The JWT payload includes the owner's `id`, `email`, `lab_id`, `user_permissions`, and an `impersonated_by` block (`admin_id`, `admin_email`, `admin_role`), with `exp` one hour out. Every impersonation writes an audit entry with action `tenant.impersonate`.

### 1B. Kill switches

| Switch | Effect |
|---|---|
| **Suspend Tenant** | Sets `SubscribedLab.status = 'suspended'`; all tenant API calls receive `403 { error: "account_suspended" }`. |
| **Force Logout All** | Bumps `token_invalidated_at` on the Lab record; auth middleware rejects any JWT whose `iat` precedes it. |

- **`PATCH /admin/labs/:labId/suspend`** — `{ suspended: true, reason? }` → returns `subscription_status` and `suspended_at`.
- **`POST /admin/labs/:labId/force-logout`** — `{ reason? }` → returns `users_affected` and `token_invalidated_at`.

## 2. Subscription & billing overrides

- **2A. Plan management** — inline plan/period dropdown. Uses existing `PATCH /admin/subscriptions/labs/:labId/change-plan` (no new endpoint).
- **2B. Date overrides** — `PATCH /admin/subscriptions/labs/:labId/override-dates` with `{ end_datetime, reason }`; returns previous/new end datetime and `overridden_by`/`overridden_at`.
- **2C. Payment logs** — `GET /admin/labs/:labId/payment-history?page&limit&status` returns paginated `SubscriptionPaymentHistory` records (amount, currency, status, Razorpay IDs, coupon, discount, plan/period, payment method) highlighting failed payments.

## 3. Geospatial mapping

An embedded Google Map on the lab detail Overview tab renders a pin from existing `latitude`/`longitude` (or geocoded `address + pincode + city + state`). **Frontend-only** — uses `@react-google-maps/api` (already installed); props come from the existing `GET /admin/labs/:labId` response. Fallback message when no coordinates resolve: *"No location data available for this tenant."*

## 4. Analytics & order velocity

- **4A. Revenue roll-ups** — `GET /admin/analytics/revenue` returns `mrr`, `arr`, `mrr_previous_month`, `mrr_growth_pct`, `active_subscriptions`, `churn_rate_pct`, `revenue_by_plan[]`, and `monthly_revenue_trend[]`. Rendered as stat cards (MRR, ARR, Active Subs, Churn) plus a trend chart.
- **4B. Order velocity** — `GET /admin/analytics/order-velocity` returns `current_7d_total`, `previous_7d_total`, `velocity_change_pct`, `avg_orders_per_day`, an `orders_per_day[]` series tagged `current`/`previous`, and `top_labs_by_velocity[]`. Rendered as a 14-day area chart (current vs previous 7d) and a top-labs table.
- **4C. Stale-account detection** — `GET /admin/analytics/stale-accounts?hours=72&page&limit` returns `stale_count`, `threshold_hours`, and `accounts[]` (last login/order timestamps, days since each, totals). Flags active tenants with no activity in 72+ hours.

## 5. System health & audit logs

- **5A. Email delivery logs** — existing `GET /admin/activity/emails`, enhanced with `GET /admin/activity/emails/stats` returning `total_sent`, `total_failed`, `failure_rate_pct`, and a `by_template[]` breakdown over a `period_days` window.
- **5B. Admin audit trail** — `GET /admin/audit-logs?page&limit&action&admin_user_id&from&to` returns paginated `logs[]` with `admin_user`, `action`, `entity_type`/`entity_id`/`entity_name`, a `details` JSON blob, and `ip_address`. Filterable action types include:

```
tenant.impersonate, tenant.suspend, tenant.unsuspend, tenant.force_logout,
subscription.update, subscription.change_plan, subscription.override_dates,
coupon.create, coupon.delete, coupon.update,
admin_user.create, admin_user.update, admin_user.delete, invoice.send_email
```

## 6. Coupon code system

### 6A. Coupon model (new)

```
id               UUID         PK
code             STRING       UNIQUE, uppercase (e.g., "LAUNCH20")
description      TEXT         nullable
discount_type    ENUM         "percentage" | "amount"
discount_value   DECIMAL      20 for 20%, or 500 for ₹500 off
max_uses         INTEGER      nullable (null = unlimited)
used_count       INTEGER      default 0
min_order_value  DECIMAL      nullable
applicable_plans JSON         nullable (e.g., ["premium","standard"], or null for all)
valid_from       DATE         NOT NULL
valid_until      DATE         nullable (null = no expiry)
is_active        BOOLEAN      default true
created_by       UUID         FK → users
created_at / updated_at / deleted_at (paranoid soft delete)
```

Indexes: `code` (unique), `is_active`, `valid_from`, `valid_until`. Association: `belongsTo User { foreignKey: 'created_by' }`.

### 6B. Admin coupon management

New page `admin-coupons.tsx` with a list table and create dialog.

- `GET /admin/coupons?page&limit&search&status` — paginated list with creator info.
- `POST /admin/coupons` — create (`201`); validation errors (`400`) include "Coupon code already exists" and "Percentage must be between 1 and 100".
- `PATCH /admin/coupons/:couponId` — partial update (`is_active`, `max_uses`, `valid_until`, etc.).
- `DELETE /admin/coupons/:couponId` — soft delete (`200`).

### 6C. Checkout — apply coupon

- **`POST /coupons/validate`** (authenticated lab user, not admin) — `{ code, subscription_id, currency }`. Valid responses return `original_amount`, `discount_amount`, `final_amount`. Invalid responses return `valid: false` plus a `reason`: `coupon_not_found`, `coupon_expired`, `coupon_not_active`, `coupon_usage_limit_reached`, `coupon_not_yet_valid`, `plan_not_applicable`, `below_min_amount`.
- **Integration:** the existing `POST /subscription-payment-history/create` already accepts `couponCode` and `discountApplied`. Flow: validate → store result → on Pay, pass to create → **backend re-validates server-side** before creating the Razorpay order at the discounted amount → on successful payment verification, increment `Coupon.used_count`.

## 7. React component hierarchy

New files (selected):

```
src/pages/admin/
  ├── admin-coupons.tsx          (coupon management)
  └── admin-audit-log.tsx        (audit trail)
src/components/admin/
  ├── impersonation/             impersonate-button.tsx, impersonation-banner.tsx
  ├── kill-switches/             kill-switch-panel.tsx
  ├── subscription/              date-override-form.tsx, payment-history-tab.tsx
  ├── maps/                      tenant-location-map.tsx
  ├── analytics/                 revenue-stats.tsx, order-velocity-chart.tsx, stale-accounts-table.tsx
  ├── audit/                     audit-log-table.tsx, email-delivery-stats.tsx
  └── coupons/                   coupon-table.tsx, create-coupon-dialog.tsx, coupon-status-badge.tsx
src/components/subscription/coupon-input.tsx
```

Modified files: `admin-layout.tsx` (add "Coupons" + "Audit Log" nav), `admin-lab-detail.tsx` (Billing tab, impersonate button, kill-switch panel, date override, location map), `admin-analytics.tsx` (revenue, velocity, stale accounts), `admin-activity.tsx` (audit trail tab, email stats), `App.tsx` (new routes), `app-layout.tsx` (impersonation banner when `impersonated_by` is present in the JWT).

## 8. Sidebar navigation

Two new items added to `navItems` in `admin-layout.tsx`: **Coupons** (`Ticket` icon, `/admin/coupons`) and **Audit Log** (`ScrollText` icon, `/admin/audit-log`).

## 9. New database models

- **Coupon** — see §6A.
- **Lab — new field** `token_invalidated_at DATE nullable`, supporting Force Logout. Auth middleware compares JWT `iat` against it; if `iat < token_invalidated_at`, the token is rejected.

## 10. API routes summary

### Admin routes (require `authenticateSuperAdmin`)

| Method | Path | Handler | Guard |
|---|---|---|---|
| POST | `/admin/impersonate` | `impersonateTenant` | super_admin |
| PATCH | `/admin/labs/:labId/suspend` | `suspendLab` | super_admin |
| POST | `/admin/labs/:labId/force-logout` | `forceLogoutLab` | super_admin |
| PATCH | `/admin/subscriptions/labs/:labId/override-dates` | `overrideSubscriptionDates` | super_admin |
| GET | `/admin/labs/:labId/payment-history` | `getLabPaymentHistory` | any admin |
| GET | `/admin/analytics/revenue` | `getRevenueAnalytics` | any admin |
| GET | `/admin/analytics/order-velocity` | `getOrderVelocity` | any admin |
| GET | `/admin/analytics/stale-accounts` | `getStaleAccounts` | any admin |
| GET | `/admin/activity/emails/stats` | `getEmailDeliveryStats` | any admin |
| GET | `/admin/audit-logs` | `getAuditLogs` | any admin |
| GET | `/admin/coupons` | `listCoupons` | any admin |
| POST | `/admin/coupons` | `createCoupon` | super_admin |
| PATCH | `/admin/coupons/:couponId` | `updateCoupon` | super_admin |
| DELETE | `/admin/coupons/:couponId` | `deleteCoupon` | super_admin |

### Public route (authenticated lab user)

| Method | Path | Handler | Auth |
|---|---|---|---|
| POST | `/coupons/validate` | `validateCoupon` | authenticateToken |

**New controllers:** `adminImpersonationController.js`, `adminAnalyticsController.js`, `adminAuditController.js`, `adminCouponController.js`, `couponController.js`.
**New routes:** `adminImpersonationRoutes.js`, `adminAnalyticsRoutes.js`, `adminAuditRoutes.js`, `adminCouponRoutes.js`, `couponRoutes.js`.

## Implementation order (suggested)

| Phase | Feature | Effort |
|---|---|---|
| 1 | Coupon model + admin CRUD + checkout integration | Medium |
| 2 | Analytics (revenue, velocity, stale accounts) | Medium |
| 3 | Audit log + email stats | Small |
| 4 | Impersonation (backend + frontend banner) | Medium |
| 5 | Kill switches (suspend + force logout) | Small |
| 6 | Subscription date overrides | Small |
| 7 | Payment history feed | Small |
| 8 | Geospatial map component | Small (frontend-only) |
| 9 | All new admin frontend pages | Large |
