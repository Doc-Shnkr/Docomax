---
title: "Super Admin Panel PRD"
sidebar_label: "Super Admin Panel"
last_update:
  date: 2026-03-09
  author: KB import
---

# Super Admin Panel (PRD)

| | |
|---|---|
| **Status** | <span className="status-badge status-draft">Draft</span> |
| **Product** | EpikDoc PRO (EpikLabs admin) |
| **Owner** | Doc / EpikDoc |
| **Last edited** | 2026-03-09 |
| **Source** | SUPER_ADMIN_PANEL_SPEC.md |

The Super Admin Panel gives platform operators the tools to manage tenants (labs and clinics), override billing, monitor health, and run discount campaigns. This PRD covers the product-facing requirements; the technical contract is in the [Super Admin Panel Spec](/engineering/super-admin-panel-spec).

## Problem

Platform operators need first-class controls to support, secure, and grow the tenant base: the ability to investigate accounts as the tenant sees them, intervene on billing, suspend bad actors, watch revenue and engagement trends, and run promotions — all with an auditable trail.

## Goals & non-goals

**Goals**

- Let admins safely impersonate a tenant for support, with full audit logging.
- Provide kill switches (suspend, force logout) for security and non-payment.
- Allow manual subscription plan and date overrides, and surface payment history.
- Surface revenue (MRR/ARR), order velocity, and stale-account analytics.
- Provide email-delivery and admin-action audit visibility.
- Introduce a reusable coupon-code system applied at checkout.

**Non-goals**

> TODO(owner): Source scope is explicitly "UI component hierarchy + JSON API payloads. No ORM/database implementation." Broader product non-goals were not stated.

## Users & use cases

- **Super admins** — full control: impersonation, suspensions, plan changes, coupon creation/deletion.
- **Support / general admins** — read-heavy access: payment history, analytics, audit logs, coupon listing.
- **Lab users** (tenant side) — apply a validated coupon at subscription checkout.

## Requirements

### Functional

**1. Tenant impersonation & access control**

- **"Log In As"** — a button on every lab/clinic record generating a short-lived (1-hour) JWT carrying the tenant owner's identity plus an `impersonated_by` claim. A confirmation dialog warns that the action is recorded. The tenant dashboard opens in a new tab and shows a persistent amber impersonation banner with time-left and an "Exit Impersonation" control.
- **Kill switches** — *Suspend Tenant* (sets subscription status to `suspended`; all tenant API calls return `403 account_suspended`) and *Force Logout All* (bumps a `token_invalidated_at` timestamp so auth middleware rejects older tokens).

**2. Subscription & billing overrides**

- **Plan management** — inline plan/period dropdown (uses existing change-plan endpoint).
- **Date overrides** — date picker to set/extend `end_datetime`, with reason captured.
- **Payment logs** — a per-tenant feed of payment history highlighting failed payments and Razorpay events, filterable and paginated.

**3. Geospatial mapping** — an embedded Google Map on the lab/clinic detail view rendering a pin from saved `latitude`/`longitude` or geocoded `address + pincode`, with a graceful "no location data" fallback (frontend-only).

**4. Analytics & order velocity**

- **Revenue roll-ups** — MRR, ARR, active subscriptions, churn rate stat cards, plus revenue-by-plan and a monthly revenue trend.
- **Order velocity** — 7-day trailing order volume vs the prior 7 days, with a top-labs-by-velocity table.
- **Stale-account detection** — a flagged list of active tenants with no login or order activity in the last 72 hours (threshold configurable).

**5. System health & audit logs**

- **Email delivery logs** — searchable feed with delivery/bounce status and a summary stats row (sent, failed, failure rate, by template).
- **Admin audit trail** — a dedicated log of all super-admin actions (impersonation, suspension, subscription changes, coupon and admin-user management) with expandable detail JSON and filters by action, admin, and date.

**6. Coupon code system**

- Admin coupon management: create, list, update, and (soft) delete reusable codes with percentage or fixed-amount discounts, usage limits, min order value, applicable plans, and validity window.
- Checkout integration: lab users apply a coupon, which is validated server-side (`POST /coupons/validate`) before the Razorpay order is created at the discounted amount; `used_count` increments on successful payment.

### Non-functional

- Every privileged action (impersonation, suspension, force logout, overrides, coupon changes) is recorded in the audit log via the existing `auditLogger` utility.
- Privileged write actions are guarded by `super_admin`; read endpoints are available to any admin.
- Coupons are always re-validated server-side; the client-side discount is never trusted.

## User stories / flows

- As a super admin investigating a support ticket, I click "Log In As" on a lab, confirm, and view the tenant dashboard with a banner that auto-expires in one hour.
- As a super admin handling non-payment, I suspend a tenant and optionally force-logout all its users.
- As an admin growing revenue, I create a `LAUNCH20` coupon valid through April 30 with a 100-use cap, and labs apply it at checkout for 20% off.
- As an admin reviewing engagement, I open the stale-accounts list to find premium tenants inactive for 4+ days and reach out.

## Success metrics

> TODO(owner): No target metrics were specified in the source. Operational KPIs surfaced by the panel (MRR/ARR, churn rate, email failure rate, order velocity) can serve as candidate metrics.

## Open questions & risks

> TODO(owner): No explicit open-questions list in the source. Implementation note: Force Logout depends on the new `Lab.token_invalidated_at` field and auth middleware comparing JWT `iat` against it — a regression here could lock out tenants. Coupon discounts must be re-validated server-side to prevent client tampering.

## Changelog

- 2026-03-09 — Imported from SUPER_ADMIN_PANEL_SPEC.md.
