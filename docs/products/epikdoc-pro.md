---
title: "EpikDoc PRO — Clinic Platform"
sidebar_label: "EpikDoc PRO"
last_update:
  date: 2026-05-09
  author: KB import
---

# EpikDoc PRO

## What it is

EpikDoc PRO is a comprehensive dental and medical clinic management SaaS platform designed to streamline clinic operations end to end. It is built as a monolithic Django REST API (Django 6.0.1 with DRF 3.16.1, Python 3.12) backed by MySQL with a read replica, deployed on AWS ECS Fargate. The platform is multi-tenant: a clinic is the organizational boundary, and the `UserClinicRelationship` model lets a single user belong to multiple clinics, with every query filtered by `clinic_id` for data isolation.

The platform spans roughly 28 database tables, 115+ API endpoints, and 27 Django applications, covering appointments, clinical notes, prescriptions, invoicing, payments, subscriptions, reporting, and AI-assisted features. It integrates Razorpay for payments, Roboflow for dental X-ray analysis, and OpenAI for transcription and chat.

## Who it's for

- **Clinic owners and administrators** who need a single system to run scheduling, billing, and staff management.
- **Doctors and consultants** who record clinical notes, manage treatment plans, and write prescriptions.
- **Reception and front-desk staff** who handle appointments, patients, and invoicing.
- **Patients**, who interact through patient-facing flows and notifications.

Supported user roles include OWNER, DOCTOR_ADMINISTRATOR, DOCTOR, DOCTOR_CONSULTANT, ADMINISTRATOR, RECEPTIONIST, FRONT_DESK, and PATIENT.

## Key capabilities

- **Appointments & calendar** — scheduling, reminders, and status history, with daily cron-driven reminders to patients and doctors.
- **Clinical records** — clinical notes (with Whisper-based voice transcription), treatment plans, prescriptions, and a drug/procedure catalog.
- **Billing & subscriptions** — invoices, payments across CASH/CARD/UPI/NETBANKING/CHEQUE, Razorpay-backed subscription plans, and promo codes.
- **AI features** — dental X-ray analysis via Roboflow, clinical-note transcription and chat via OpenAI, and LLM-driven appointment and chat flows.
- **Multi-tenancy & access control** — clinic-scoped data isolation through `UserClinicRelationship`, JWT authentication with token rotation and blacklist, and custom header middleware for request context.
- **Notifications** — transactional email via AWS SES (9 templates) and SMS via AWS SNS (7 DLT-compliant templates), plus a 6-digit OTP system.
- **Auditing & compliance** — soft deletes (`is_deleted`), audit logging on 25 models, and daily audit-log archival to S3.

## Platform modules

EpikDoc PRO is the umbrella platform under which several specialized products operate:

- **[XrayIQ](/products/xrayiq)** — AI dental imaging and X-ray pathology detection (Roboflow-powered classification and segmentation).
- **[EpikVoice](/products/epikvoice)** — voice-driven clinical note capture and transcription.
- **[EpikLabs](/products/epiklabs)** — dental lab order management and lab-clinic collaboration.
- **[EpikCRM](/products/epikcrm)** — clinic CRM, patient import, and relationship management.
- **[Patient LLM](/products/patient-llm)** — patient-facing LLM chat and discovery experiences.

## Related docs

- [Architecture Overview](/engineering/architecture-overview)
- [Authentication & Onboarding PRD](/prd/prd-authentication)
- [Super Admin Panel PRD](/prd/prd-super-admin-panel)
- [Feature Backlog](/engineering/feature-backlog)

---

*Source: EpikDoc_Backend_Architecture_KT_Document.docx, EpikDoc-V3-Backend-Infrastructure-Guide.docx, FEATURE-BACKLOG.md · Last edited: 2026-05-09*
