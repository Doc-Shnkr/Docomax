---
title: "EpikLabs"
sidebar_label: "EpikLabs"
last_update:
  date: 2026-03-09
  author: KB import
---

# EpikLabs

## What it is

EpikLabs (epiklab.ai) is a cloud-based, mobile-first dental lab management SaaS platform that digitizes the end-to-end workflow of a dental laboratory — from order intake and production tracking to clinic communication, shipment management, attendance, and billing. It replaces paper-based workflows with a unified digital operating system that answers operational questions such as which cases are in production, which clinics owe payments, which technicians are idle, and where cases are right now. EpikLabs targets dental labs across India, the GCC, and global markets, with INR pricing primary and USD pricing for international plans.

## Who it's for

- **Lab Admins** — manage users, settings, subscriptions, and overall operations with full access.
- **Receptionists** — handle order intake, client communication, and invoicing.
- **Technicians** — view assigned cases, update workflow status, and add notes.
- **Department Heads** — oversee department workflow and manage team assignments.
- **Stock Technicians** — manage materials and inventory.
- **Delivery Agents** — handle shipment dispatch and tracking.
- **Clinic Admins** — partner clinics that view orders placed with their connected labs via a dedicated portal.
- **Super Admins** — platform-level operators monitoring all labs, subscriptions, and analytics.

## Key capabilities

- **Order management** — order intake with an ExoCAD-style clickable FDI tooth chart, per-tooth crown type/shade/notes, an implant information module, an 18-stage order status lifecycle, a bidirectional query/clarification system, "Fitting Done" case-completion flagging, post-closure ratings, and file attachments (JPG, PNG, STL, OBJ, DICOM) with drag-and-drop and mobile camera capture.
- **Workflow & department management** — department-level workflow views (Plaster, CAD-CAM, Metal, Ceramic, QC, Delivery), case assignment to technicians, and workflow-transfer notifications.
- **Client & doctor CRM** — clinic and doctor profiles, multi-clinic support, outstanding-dues tracking with a ledger view, and monthly ledger WhatsApp notifications.
- **Shipment & delivery tracking** — multiple shipment types, courier integration (Aramex, Shippo, Other), status tracking, delivery-agent assignment, and a filterable shipment dashboard.
- **Attendance & HR** — daily check-in/out, a cron that auto-marks absences, leave management, and department-level reports across Basic/Detailed/Advanced tiers.
- **Invoicing & payments** — per-client invoices with PDF download, Razorpay payment gateway (INR + international), payment history, and an outstanding-dues dashboard.
- **WhatsApp notifications** — automated messaging for workflow, order, billing, and reminder events via the WhatsApp Business API (Interakt / Twilio / Meta adapter pattern) with templates, consent management, and queue processing.
- **Analytics & reports** — order, client, lab-performance, revenue, and attendance reporting with PDF/Excel/CSV export.
- **Super Admin Panel** — an internal SaaS dashboard with platform KPIs, lab health scoring, trial/onboarding funnels, a global activity map, revenue roll-ups, impersonation, and coupon management.
- **Clinic Partner Portal** — a separate JWT-authenticated portal where partner clinics view order status, raise queries, toggle "Fitting Done," and review monthly ledgers.

## Related docs

- [PRD: EpikLab](/prd/prd-epiklab)
- [PRD: EpikLab WhatsApp Notifications](/prd/prd-epiklab-whatsapp-notifications)
- [EpikLab Technical Specification & Schema](/engineering/epiklab-technical-spec)
- [WhatsApp Notification System Design](/engineering/whatsapp-notification-system)
- [EpikLab Codebases (backend & frontend)](/engineering/epiklab-codebases)

---

*Source: 2026-03-09_EpikLab-PRD.pdf, 2026-02-26_ENG-EpikLab-Product-Features.pdf · Last edited: 2026-03-09*
