---
title: "Backend Architecture Overview"
sidebar_label: "Architecture Overview"
last_update:
  date: 2026-05-09
  author: KB import
---

# Backend Architecture Overview

*Source: EpikDoc_Backend_Architecture_KT_Document.docx (2026-02-22), EpikDoc-V3-Backend-Infrastructure-Guide.docx (2026-05-09) · Last edited: 2026-05-09*

EpikDoc is a dental/medical clinic management SaaS platform. The backend is a **monolithic Django REST API** (not microservices) — all features live in a single application.

## Technology stack

| Component | Technology |
|---|---|
| Framework | Django 6.0.1 + DRF 3.16.1 |
| Language | Python 3.12 |
| Database | MySQL + read replica (Aurora MySQL 8.0 in production) |
| Authentication | JWT (SimpleJWT) with token rotation + blacklist |
| Deployment | AWS ECS Fargate + CodeBuild |
| Payments | Razorpay |
| Vision AI | Roboflow |
| LLM | OpenAI API (direct, no LangChain) |

| Metric | Count |
|---|---|
| Database tables | 28 |
| API endpoints | 115+ |
| Django apps | 27 |
| AWS services | 5 |
| Email templates | 9 |
| SMS templates | 7 |

## Request flow

```mermaid
flowchart LR
    A[Client + custom headers] --> B[Middleware]
    B --> C[JWT Auth]
    C --> D[URL Router]
    D --> E[View]
    E --> F[Serializer]
    F --> G[(DB: primary / read replica)]
    G --> H[Response]
```

The platform is multi-tenant: the **clinic** is the organizational boundary. The `UserClinicRelationship` model lets users belong to multiple clinics, and all queries are filtered by `clinic_id` for data isolation.

### Database setup

- **Primary MySQL** — write operations.
- **Read replica** — read queries (read scalability).
- `STRICT_TRANS_TABLES` mode enabled.

## API headers & authentication

### Required custom headers

| Header | Purpose | Type |
|---|---|---|
| `x-user-id` | User identifier | UUID |
| `x-clinic-id` | Clinic context | UUID |
| `x-user-type` | User role | String |
| `x-user-clinic-id` | User-clinic relationship | UUID |
| `x-appointment-id` | Appointment context | UUID |
| `x-timezone` | User timezone | String (default `Asia/Kolkata`) |

### User roles

OWNER, DOCTOR_ADMINISTRATOR, DOCTOR, DOCTOR_CONSULTANT, ADMINISTRATOR, RECEPTIONIST, FRONT_DESK, PATIENT.

### JWT configuration

| Setting | Value |
|---|---|
| Access token lifetime | 1 hour (prod), 24 hours (dev) |
| Refresh token lifetime | 1 day |
| Rotation enabled | Yes |
| Blacklist after rotation | Yes |
| Auth header type | Bearer |

### Mobile OTP authentication

A custom `MobileNumberBackend` provides SMS-based auth: 6-digit OTP with 10-minute expiry, across three action types (registration, forgot_password, login). Mobile number pattern: `+91XXXXXXXXXX` (12+ digits).

## Repositories & code structure

| Repository | Purpose | Files |
|---|---|---|
| `epikdoc-backend-api` | Main API application | 346 Python files |
| `epikdoc-backend-common` | Shared models/utilities | 51 Python files |

**27 Django apps**: auths, clinic, users, files, procedure_catalog, appointments, invoices, clinical_notes, payments, support, appointment_calendar, timeline, prediction, drugs, prescription, epikdoc_import, reports, subscriptions, treatment_plan, promocodes, dashboard, crons, llm.public, llm.appointment, llm.chats, core.

Each app follows a standard structure (`models.py`, `views.py`, `urls.py`, `serializers.py`, `admin.py`, `migrations/`). Shared components include `aws_handler/`, `handlers/` (Razorpay, Roboflow), `utils/`, `helper/`, `Middleware/` (custom header validation), and `Mixins/` (9 serializer mixins).

## Data model

28 models organized by domain. All tables are prefixed `ed_`, use UUID primary keys, and 25 models have audit logging.

| Category | Models | Tables |
|---|---|---|
| User & Auth | Users, UserClinicRelationship, PatientViewHistory | 3 |
| Clinic | Clinic | 1 |
| Appointments | Appointment, AppointmentReminder, AppointmentStatusHistory | 3 |
| Clinical Data | ClinicalNotes, Prediction | 2 |
| Prescriptions | Prescriptions, PrescriptionItems, DrugCatalog, ProcedureCatalog | 4 |
| Invoicing | Invoice, InvoiceItem, Payment | 3 |
| Subscriptions | SubscriptionPlan, SubscribedClinic, SubscriptionPaymentHistory, PromoCodes, PromoCodeSubscriptionPlan, PromoCodeUsageHistory | 6 |
| LLM & Chat | LLMChatThreads, LLMUserChat | 2 |
| Files & Import | UserFiles, EpikdocImport | 2 |
| Support | Support, Timeline | 2 |

**Design patterns:** UUID primary keys (distributed systems), soft deletes (`is_deleted` for compliance), audit logging (django-auditlog), JSON fields for schema flexibility, auto `created_at`/`updated_at` timestamps, CASCADE deletes on most ForeignKeys, calculated fields in `save()` methods (invoices, subscriptions), database-level unique constraints, and indexes on frequently-queried fields.

## API endpoints

115+ endpoints across 21 groups. All require `IsAuthenticated` except auth, health, and webhooks.

| Group | Path | Count |
|---|---|---|
| Authentication | `/auths/` | 11 |
| Clinic Management | `/clinic/` | 9 |
| Users | `/users/` | 7 |
| Appointments | `/appointment/` | 12 |
| Calendar | `/calender/` | 2 |
| Clinical Notes | `/clinical-notes/` | 6 |
| Procedures | `/procedure-catalog/` | 5 |
| Drugs | `/drugs/` | 5 |
| Prescriptions | `/prescription/` | 5 |
| Invoices | `/invoice/` | 5 |
| Payments | `/payment/` | 6 |
| Treatment Plans | `/treatments/` | 6 |
| Timeline | `/timeline/` | 2 |
| Reports | `/reports/` | 7 |
| Dashboard | `/dashboard/` | 1 |
| Support | `/support/` | 3 |
| Prediction | `/prediction/` | 6 |
| Subscriptions | `/subscriptions/` | 7 |
| Promo Codes | `/promocodes/` | 1 |
| Import | `/import/crm/` | 4 |
| LLM | `/llm/*` | 12 |

## Infrastructure & AWS

| Service | Purpose | Details |
|---|---|---|
| S3 | File storage | 3 buckets: CRM_FILES, IMPORT_FILE, AUDIT_LOG |
| SES | Email | 9 templates, sender `no-reply@epikdoc.ai` |
| SNS | SMS | 7 templates, sender ID `EPKDOC` |
| ECS Fargate | Task execution | Import processing, background jobs |
| SQS | Message queue | Future queue processing |
| CodeBuild | CI/CD | Build and deployment pipeline |
| Secrets Manager | Secrets | Credentials and env vars |
| CloudWatch | Logging | Container and application logs |

### Container & deployment

- **Base image:** `python:3.12-slim`
- **Web server:** Gunicorn with Uvicorn workers
- **Port:** 8000
- **Workers:** `2 * CPU_CORES + 1` (calculated at runtime)

**CodeBuild pipeline:** Pre-build fetches secrets from Secrets Manager → Build builds the Docker image with GitHub credentials → Post-build pushes the image to ECR.

### Environment variables (30+)

Grouped by category: Core (`SECRET_KEY`, `ENVIRONMENT`, `DEBUG`, `ALLOWED_HOSTS`, `BASE_URL`), Database (`DB_NAME`, `DB_USER`, `DB_HOST`, `READ_DB_HOST`, `DB_PORT`), AWS (region, S3 buckets, SNS), ECS (cluster/task/subnets/security groups), Payment (Razorpay), AI/ML (`ROBOFLOW_API_KEY`, `OPENAI_API_KEY`), CORS, and Support.

> Credentials (DB password, AWS keys, Razorpay secret, OpenAI/Roboflow keys, Django `SECRET_KEY`) are stored in AWS Secrets Manager. Never commit them. See the [local setup runbook](/engineering/runbook-local-setup).

## V3 Blue/Green deployment

The V3 backend follows a **Blue/Green** strategy: V3 (Green) runs in parallel with V2 (Blue, current production). All user traffic stays on V2 until V3 is fully tested and an ALB rule flip is executed. The core principle is **zero downtime and zero data loss** — V2 stays live throughout setup, and rollback (flip the ALB rule back) takes ~30 seconds.

| Layer | V2 (Blue — prod) | V3 (Green — new) |
|---|---|---|
| ECS Service | `Epikdoc-CRM-Setup-crm-svc` | `Epikdoc-CRM-Setup-crm-svc-v3` |
| Docker Image | `epikdoc-crm-backend-api:latest` | `epikdoc-crm-backend-api:v3` |
| Database | `epikdoc-crm-backend` | `epikdoc-crm-backend-v3` |
| Target Group | `Epikdo-Targe-OIWABSMRWKKJ` | `Epikdoc-V3-Backend-TG` |
| Secret | `epikdoc-crm-backend-api` | `epikdoc-crm-backend-api-v3` |
| Traffic | 100% (live) | 0% until flip |

```mermaid
flowchart TD
    ALB[Application Load Balancer] -->|default rule| V2TG[V2 Target Group]
    ALB -.->|after flip| V3TG[V3 Target Group]
    V2TG --> V2[V2 ECS Service<br/>image: latest]
    V3TG --> V3[V3 ECS Service<br/>image: v3]
    V2 --> DB2[(epikdoc-crm-backend)]
    V3 --> DB3[(epikdoc-crm-backend-v3)]
```

**Setup sequence (steps 1–9, completed):** create `main-v3` branch → take RDS snapshot → restore V3 DB cluster (Aurora MySQL 8.0, serverless v2 scaling 0.5–64) → create V3 CodeBuild project pointing at `main-v3` → build and push the `:v3` image → create V3 target group (health check `/health`) → clone Secrets Manager entry and repoint `DB_HOST` → register V3 ECS task definition → create the V3 ECS service.

**Pending steps (10–12, require developer sign-off):** run 19 migrations against V3 DB only → smoke-test critical flows → flip the ALB rule to go live.

Two migrations are data-heavy and high-risk: `users/0010_backfill_legacy_patients` (12k+ rows, bulk_update, ~5–15 min) and `users/0014_patient_profile_user_identifier_uniq` (dedup pass, ~5–10 min). The other 17 are low-medium-risk DDL.

**Safety rules:** never run migrations against the V2 DB; never delete the V2 ECS service until V3 is stable for 24+ hours; never skip the RDS snapshot; never flip the ALB without a developer smoke-test confirmation; exclude the `credits/0006` WhatsApp migration (separate branch). Always save all ARNs before a session, watch CloudWatch for 30+ minutes after a flip, and keep V2 running as the rollback path.

> WhatsApp + Communication (BE PR #195 / FE PR #414) and the Frontend V3 setup are out of scope for this deployment.

## Third-party integrations

- **Razorpay** — payments for subscriptions and invoices. Methods: CASH, CARD, UPI, NETBANKING, CHEQUE. Webhook `/subscriptions/webhook`, signature verification, statuses PENDING/SUCCESS/FAILED/REFUNDED. *Tech debt: no reconciliation for missed webhooks.*
- **Roboflow** — dental X-ray analysis. Projects: `iopa-opg-classification` (OPG vs IOPA), `opg-pathology-segmentation`, `stage-1-launch` (IOPA/intraoral pathology).
- **OpenAI** — Whisper-1 for clinical-note audio transcription; GPT models for chat/question generation. Direct Python package (no LangChain).
- **AWS SES / SNS** — email and SMS notifications (see below).

## Notification system

- **Email (SES)** — 9 templates initialized at container startup, sender `no-reply@epikdoc.ai`: WELCOME_EMAIL, APPOINTMENT_PATIENT_EMAIL, APPOINTMENT_DOCTOR_EMAIL, RESET_PASSWORD_EMAIL, EMAIL_VERIFICATION_EMAIL, SUPPORT_ACKNOWLEDGE_EMAIL, INVITE_MEMBER_EMAIL, PATIENT_OUTSTANDING_BALANCE_REMINDER_EMAIL, EPIKDOC_IMPORT_CONFIRMATION_EMAIL.
- **SMS (SNS)** — 7 DLT-compliant templates, sender ID `EPKDOC`, transactional, region `ap-south-1` (e.g., PATIENT_APPOINTMENT_CONFIRMATION, REGISTRATION_OTP, LOGIN_OTP, RESET_PASSWORD_OTP, DOCTOR_APPOINTMENT_REMINDER).
- **OTP** — 6 digits, 10-minute expiry; actions registration/forgot_password/login.
- **Email verification** — UUID token, 10-minute expiry.

## Cron jobs & background tasks

- **02:00 UTC (7:30 IST) daily** — appointment reminders: SMS to doctors (appointment count) and SMS/email to patients (appointment details) for the current day.
- **18:30 UTC daily** — subscription management (expire subscriptions past `end_datetime`, activate newly valid ones, update `is_subscription_active`) and audit-log archival (last 24h of logs zipped as JSON + CSV, uploaded to `AUDIT_LOG_BUCKET`, then deleted from the DB).

## Known tech debt & open items

| # | Issue | Severity | Suggested fix |
|---|---|---|---|
| 1 | Razorpay webhook may fail though payment succeeds | High | Periodic reconciliation job checking Razorpay orders |
| 2 | X-ray S3 paths have no expiry | Medium | Presigned URL expiry (e.g., 1 hour) |
| 3 | Old Docker images not cleaned up in ECR | Medium | ECR lifecycle policy |
| 4 | OpenAI prompt hardcoded in API code | Low | Externalize to config |
| 5 | Developers hardcode secrets locally | Medium | Local secret manager or `.env` with `.gitignore` |
| 6 | Lab and CRM use separate RDS clusters | Low | Consolidate into one cluster |
| 7 | API Gateway proxy prevents per-endpoint auth/rate limits | Medium | Review API Gateway architecture |
| 8 | WAF status on CloudFront unknown | Low | Verify WAF status |
| 9 | RDS snapshot interval unconfirmed | Medium | Verify backup policy |
| 10 | Using Whisper-1 (not latest) | Low | Compare newer models |

**Additional recommendation:** add RBAC/permission mapping — all authenticated users are currently treated equally.

## Key architectural decisions

- Monolithic Django (not microservices) for simplicity at current scale.
- Multi-tenancy via `UserClinicRelationship`.
- JWT with rotation + blacklist for security.
- Custom header middleware for request context (plus a second middleware for LLM routing).
- AWS ECS Fargate for orchestration; MySQL read replica for read scalability.
- Direct OpenAI integration (no LangChain); Razorpay for payments; Roboflow for image analysis.
