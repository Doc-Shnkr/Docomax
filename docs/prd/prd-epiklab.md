---
title: "PRD: EpikLab Dental Lab Management Platform"
sidebar_label: "EpikLab"
last_update:
  date: 2026-03-09
  author: KB import
---

# PRD: EpikLab Dental Lab Management Platform

| | |
|---|---|
| **Status** | <span className="status-badge status-shipped">Shipped</span> |
| **Product** | EpikLabs |
| **Owner** | Doc / EpikDoc |
| **Last edited** | 2026-03-09 |
| **Source** | 2026-03-09_EpikLab-PRD.pdf |

## 1. Problem

Dental laboratories run their end-to-end operations — order intake, production tracking, clinic communication, shipment, attendance, and billing — on paper-based and fragmented workflows. There is no single source of truth that answers operational questions such as: Which cases are in production? Which clinics owe payments? Which technicians are idle? Where are my cases right now? Labs need a unified, mobile-first digital platform accessible on any device.

## 2. Goals & non-goals

**Goals**

- Build a data-driven operating system for dental labs covering the full lab workflow.
- Digitize order intake with a graphical FDI tooth chart and structured implant data to speed case creation and reduce remakes.
- Provide department-level workflow tracking, shipment logistics, CRM, attendance, invoicing, and analytics in one platform.
- Be mobile-first, targeting lab technicians, receptionists, and admins across India and the GCC.
- Offer a tiered subscription model (Trial / Basic / Standard / Premium) with INR-primary and USD international pricing.
- Provide an internal Super Admin Panel for platform operations, sales, support, and leadership.
- Provide a Clinic Partner Portal for connected clinics to track orders.

**Non-goals**

> TODO(owner): Explicit non-goals are not stated in the source. Items deferred to later phases (mobile app, AI/ML analytics, route optimization, GraphQL API, ExoCAD STL integration, GDPR/EU expansion) are tracked under the Future Roadmap rather than the current scope.

## 3. Users & use cases

| Role | Responsibility |
|---|---|
| Lab Admin | Manages users, settings, subscriptions, overall operations. Full access. |
| Receptionist | Handles order intake, client communication, invoicing. |
| Technician | Views assigned cases, updates workflow status, adds notes. |
| Department Head | Oversees department workflow, manages team assignments. |
| Stock Technician | Manages materials and inventory. |
| Delivery Agent | Handles shipment dispatch and tracking. |
| Clinic Admin | Partner clinic portal: views orders placed with connected labs. |
| Super Admin | Platform-level oversight: all labs, subscriptions, analytics. |

## 4. Requirements

### Functional

**4.1 Order management**

- Order intake form with an ExoCAD-style clickable FDI tooth chart (1–48), quadrant-based grid layout (Upper Right → Lower Left), hover/selection states, and grouped actions ("Select All Anteriors," "Clear All").
- Per-tooth configuration: crown type (PFM, Zirconia, Metal), shade/staining, and notes.
- Implant information module: implant system (Nobel Biocare, Straumann, etc.), connection type (e.g., Internal Hex, Conical), healing cap present (Yes/No), and scan body type; supports STL / intraoral scan uploads.
- Order status lifecycle: Intake → In Department → QC → Ready → Dispatched → Delivered (18 statuses in the underlying enum).
- Bidirectional query/clarification system, including a "Raise Query" feature (e.g., lab requesting shade confirmation).
- Case completion: "Fitting Done" toggle (visible to the dentist), auto-flagged as "Assumed Fitted" after a configurable timeout (default 15 days, configurable 7–30 days per lab); flag triggers archive and a post-case rating flow.
- Post-closure rating: 1–5 stars, sentiment tags ("Excellent," "Average," "Delayed," "Damaged," etc.), and optional text comments from both lab and dentist, feeding lab/clinic profile pages.
- File attachments: JPG, PNG, STL, OBJ, DICOM with drag-and-drop and a mobile camera button (capture → compress → upload); auto-labeling by file type.
- Threaded technician notes with department badge, timestamps, and mentions (e.g., `@reception`).

**4.2 Workflow & department management**

- Department-level workflow views (Plaster, CAD-CAM, Metal, Ceramic, QC, Delivery).
- Case assignment to technicians with notifications.
- Workflow-transfer and work-assignment notifications via WhatsApp + email.
- Department-head oversight of team assignments and status visibility.

**4.3 Client & doctor management (CRM)**

- Client (clinic) profiles with contact info, address, delivery method, and coordinates.
- Doctor profiles linked to clients with specialization, contact, and order history.
- Multi-clinic support via a separate portal.
- Outstanding-dues tracking per client with a ledger view and monthly ledger WhatsApp notification.

**4.4 Shipment & delivery tracking**

- Shipment types: Lab → Clinic, Lab → Doctor, Clinic → Doctor.
- Courier integration (Aramex, Shippo, Other).
- Shipment status: Ready → Dispatched → In Transit → Delivered.
- Delivery-agent assignment and tracking; configurable per-shipment platform fee.
- Shipment dashboard filterable by date range, status, type, and courier.

**4.5 Attendance & HR**

- Daily check-in/check-out for lab staff.
- Attendance cron that auto-marks absent if no check-in by a cutoff.
- Leave management: request, approval/rejection, balance tracking.
- Department-level attendance reports; tiers from Basic (per role) to Advanced (per department + analytics).

**4.6 Invoicing & payments**

- Per-client invoice generation with line items (products + quantities) and PDF download.
- Razorpay payment gateway (INR + international) with payment history by method (UPI, card, netbanking).
- Outstanding-dues dashboard per client.
- Subscription billing via Razorpay with HMAC-SHA256 webhook verification.

**4.7 WhatsApp notifications**

- Provider options via adapter pattern (Twilio WhatsApp / Meta Business API; Interakt in production).
- High-priority triggers: workflow transfer, work assignment, query raised, order received, order ready.
- Medium-priority triggers: monthly ledger, shipment tracking, payment received, invoice generated.
- Low-priority triggers: daily technician work summary, overdue payment reminder.
- Template management, consent (opt-in/out) management with audit trail, quiet hours, queue processing with rate limiting/retry, and fallback to in-app notification. (Detailed in the dedicated WhatsApp PRD.)

**4.8 Analytics & reports**

- Order analytics (status funnel, avg time per stage, query rate), client reports, lab-performance, revenue, and attendance reports.
- Export to PDF, Excel, and CSV.

**4.9 Super Admin Panel (internal SaaS dashboard)**

- Dashboard: KPI cards (total labs Trial/Paid, MRR/ARR, active users last 30 days, avg lab health score), plan distribution, 30-day usage stats, alerts (labs over 80% of plan limits, trials expiring in 7 days, labs inactive 14+ days), a global activity snapshot, and a trial-expiration taskbar.
- Labs management: searchable/filterable table; status types Trial / Active / Suspended / At-risk / Churned; lab 360 detail view; admin actions (impersonate, force logout, suspend/unsuspend, payment logs).
- Lab health score: `Health = 0.35*A + 0.25*U + 0.20*D + 0.20*(100-R)`, range 0–100, where A = Activity (35%), U = Usage-vs-plan fit (25%), D = Adoption & completeness (20%), R = Risk (20%, inverted). Thresholds: 80–100 Healthy (green), 50–79 Watch (amber), &lt;50 At Risk (red).
- Trials & onboarding funnel, global activity map (labs/clinics/doctors markers, clusters, heat maps, pincode radius search), and revenue/analytics (MRR/ARR trend, revenue by plan/lab/region, order velocity, stale accounts, coupon redemption).
- 13 admin pages at `/admin/*` with separate authentication (Login, Dashboard, Labs, Lab Detail, Users, Subscriptions, Orders, Shipments, Trials, Activity, Invoices, Analytics, Coupons).

**4.10 Clinic Partner Portal**

- Separate clinic-admin JWT (`user_type: 'clinic_admin'` with a `clinic_ids` array); `X-Clinic-ID` header selects the active clinic context.
- Order visibility (status, files, workflow progress), raise queries and view responses, "Fitting Done" toggle, monthly ledger view, and a doctor portal (invite doctors, view their order queries).

### Non-functional

- Mobile-first, accessible on any device; target greater than 50% of sessions from mobile/tablet.
- Multi-tenant isolation by `lab_id`; clinic isolation by `clinic_id`; super admin operates without a `lab_id`.
- WhatsApp delivery rate target greater than 95%.
- Average order processing time (Intake → Dispatched) under 48 hours.

> TODO(owner): Formal security, availability, and DPDP/GDPR compliance targets are not specified for the current phase (EU/GDPR is a Phase 3 roadmap item).

## 5. User stories / flows

- As a **receptionist**, I want to create an order by clicking teeth on an FDI chart and setting crown type/shade per tooth, so that case creation is faster with fewer remakes.
- As a **technician**, I want to see cases assigned to me and update workflow status with threaded notes, so that hand-offs between departments are traceable.
- As a **department head**, I want WhatsApp/email notifications when work is assigned or transferred, so that the team acts promptly.
- As a **dentist (clinic admin)**, I want to track my orders, raise queries, and toggle "Fitting Done" in a partner portal, so that I stay informed without calling the lab.
- As a **lab admin**, I want to generate invoices and collect payment via Razorpay and track outstanding dues, so that billing is consolidated.
- As a **super admin**, I want platform KPIs, lab health scores, and a trial funnel, so that I can spot at-risk labs and drive conversion.

## 6. Success metrics

| Metric | Target | Measurement |
|---|---|---|
| Trial to Paid Conversion | &gt;30% | Labs converting from trial within 30 days |
| Lab Health Score | &gt;70 avg | Average health score across all active labs |
| Daily Active Users | &gt;60% | % of lab users active on any given day |
| Order Processing Time | &lt;48h avg | Avg time from Intake to Dispatched |
| Churn Rate | &lt;5%/month | Labs not renewing subscription |
| WhatsApp Delivery Rate | &gt;95% | Successfully delivered WhatsApp notifications |
| Support Ticket Volume | Decreasing | Tickets per 100 active labs/month |
| Mobile Usage | &gt;50% | % of sessions from mobile/tablet |

## 7. Open questions & risks

- **OneDrive sync conflicts**: Edit/Write tooling fails with `EEXIST` errors on OneDrive-synced project directories; workaround is to write scripts to a temp directory and execute them.
- **CRLF line endings**: All backend files use Windows CRLF; naive `\n` string replacements fail silently.
- **Empty staging/production DB**: The Cloud SQL database was empty because the MySQL dump was never imported, causing the Super Admin Panel to show 0 labs — requires import via GCP Console or the Cloud SQL Auth Proxy + mysql CLI.
- **Password-reset link base URL**: `emailListeners.js` uses `UI_BASE_URL` (default `https://www.epiklab.ai`); if unset in staging Secret Manager, staging reset emails point to production. Must set `UI_BASE_URL=https://staging.epiklab.ai` in staging secrets.
- **Admin token key**: The admin panel stores its JWT as `adminAuthToken` (not `authToken`); using the wrong key causes silent 401 loops.

> TODO(owner): Quantify remaining product risks and dependencies for upcoming phases.

## Subscription plans & pricing

| Feature | Trial (7 days) | Basic | Standard | Premium |
|---|---|---|---|---|
| Price (INR/mo) | Free | ₹2,799 | ₹3,999 | ₹7,999 |
| Price (USD/mo) | Free | $29 | $49 | $99 |
| Max Users | 20 | 20 | 50 | 150 |
| Max Clients | 10 | 25 | 60 | 150 |
| Orders/month | 10 | 500 | 1,500 | 4,000 |
| Max Doctors | 10 | 200 | 500 | 1,500 |
| Max Products | 10 | 300 | 700 | 2,000 |
| Product Categories | 10 | 30 | 60 | 150 |
| Departments | 10 | 10 | 20 | 50 |
| Storage | 1 GB | 10 GB | 25 GB | 100 GB |
| Attendance | No | Basic | Detailed | Advanced |
| WhatsApp | No | Limited | Higher caps | Highest + priority |
| Analytics | Basic | Yes | Yes | Advanced drill-down |
| Bulk Imports & API Access | No (coming soon) | Annual only | Annual only | Annual only |
| Doctor Dashboard & Queries | No (coming soon) | Annual only | Annual only | Annual only |

Usage caps reset every billing cycle.

## Future roadmap

**Phase 2 (3–6 months)** — Real-time shipment tracking with live agent location; advanced map analytics and territory management; automated scheduled reporting/email; bulk operations; mobile app (iOS + Android); WhatsApp Business API integration (Meta + Twilio adapter); fine-grained RBAC; Slack/email alerts for at-risk labs and high-usage trials.

**Phase 3 (6–12 months)** — AI/ML predictive analytics (churn, conversion likelihood); delivery route optimization; 2FA + SSO; third-party integrations (HubSpot/Salesforce CRM, accounting); GraphQL partner API; doctor-facing mobile app; ExoCAD STL workflow integration; EU/US expansion with GDPR compliance.

## Feature delivery status (Feb 2026 engineering tracker)

| Feature | Priority | ETA | Status / notes |
|---|---|---|---|
| Enhanced order form with FDI tooth selector | High | 2 sprints | Planned |
| Implant information module | Medium | 1 sprint | Planned |
| Case completion / Fitting Done flag | High | 1 sprint | Planned |
| Technician notes visibility (threaded) | Medium | 0.5 sprint | Partially implemented; improve UI to show thread history by default |
| File attachment ease (WhatsApp-style) | High | 1.5 sprints | Planned |
| Auto-closure timer customization | Medium | 1 sprint | Planned |
| Order rating workflow (post-closure) | — | — | Planned, with "Top Rated" lab badges as a gamification idea |

## Changelog

- 2026-03-09 — Imported from 2026-03-09_EpikLab-PRD.pdf (enriched by 2026-02-26_ENG-EpikLab-Product-Features.pdf and 2026-03-09_EpikLab-Session-Prompts-and-Plans.pdf).
