---
title: "PRD: EpikLab WhatsApp Notification System"
sidebar_label: "WhatsApp Notifications"
last_update:
  date: 2026-03-21
  author: KB import
---

# PRD: EpikLab WhatsApp Notification System

| | |
|---|---|
| **Status** | <span className="status-badge status-review">Draft</span> |
| **Product** | EpikLabs |
| **Owner** | Dr. Sanjeet Shanker |
| **Last edited** | 2026-03-21 |
| **Source** | EpikLab_WhatsApp_Notifications_PRD(1).docx |

> Version 2.0 — March 22, 2026. Status (per source): Draft.

## 1. Problem

EpikLab labs need to keep doctors and clinics informed when orders are created, status changes, or deliveries are scheduled — today this requires manual follow-up calls and texts. A WhatsApp integration was built in March 2026 but had critical defects preventing message delivery (empty env-var API key, templates stuck "pending," missing base URL, hardcoded country code, and an auth logout loop). This PRD defines fixing the existing integration and adding new notification templates for the Doctor Login Portal and the Doctor Dashboard (patient order tracking).

## 2. Goals & non-goals

**Goals**

- Enable labs to send automated WhatsApp notifications from EpikLab without manual follow-up, powered by Interakt (WhatsApp Business API).
- Fix the existing integration: template sync, per-lab API keys, and message triggering.
- Add notification templates for Doctor Login events and Doctor Dashboard (patient order) events.
- Support per-lab Interakt accounts, opt-in consent, queue processing with rate limiting, retry, and a message log for delivery tracking.

**Non-goals**

> TODO(owner): Explicit non-goals are not stated in the source. Interakt template management is out of scope to automate — Interakt exposes no template-management API, so template creation/approval happens manually in the Interakt dashboard.

## 3. Users & use cases

- **Lab admins** — configure their lab's Interakt account, API key, and templates; monitor delivery.
- **Doctors / clinics** — receive order lifecycle, billing, and portal-access notifications without logging in.
- **Patients** — (recipient type supported in the message log) receive shipment tracking updates where applicable.

## 4. Requirements

### Functional

**4.1 Fixes to the existing integration (already applied)**

| Issue | Root Cause | Fix Applied | Status |
|---|---|---|---|
| API key read from env var (empty) | `utils/whatsapp.js` used `process.env.INTERAKT_API_KEY` | Now reads per-lab API key from `WhatsappConfig` DB table | Fixed |
| Templates stuck at "pending" | `syncTemplates()` defaulted status to "pending" | Now defaults to "approved" when syncing | Fixed |
| Interakt base URL missing | `INTERAKT_API_BASE_URL` empty in production | Hardcoded fallback to the Interakt v1 API base URL | Fixed |
| Country code hardcoded +91 | Only supported Indian numbers | Now reads `country_code` from `WhatsappContact` table | Fixed |
| Logout loop on homepage | `clearAuthData()` didn't remove `active_lab_id` | Now clears `active_lab_id` from localStorage | Fixed |

**4.2 New notification templates**

*Existing workflow templates*

| Trigger Type | Template Name | Variables | Description |
|---|---|---|---|
| WORKFLOW_TRANSFER | order_update_notification | order_id, from_dept, to_dept, patient_name | Order transferred between departments |
| WORK_ASSIGNED | (to be configured) | order_id, assigned_to, department, due_date | Work assigned to a technician |

*Doctor login events*

| Trigger Type | Suggested Template | Variables | When Sent |
|---|---|---|---|
| DOCTOR_WELCOME | doctor_welcome_v1 | doctor_name, lab_name, login_url | Doctor first invited/registered |
| DOCTOR_LOGIN_OTP | doctor_login_otp_v1 | doctor_name, otp_code, expiry_minutes | Doctor requests login OTP |
| DOCTOR_PASSWORD_RESET | doctor_password_reset_v1 | doctor_name, reset_link, expiry_hours | Doctor requests password reset |
| DOCTOR_ACCOUNT_ACTIVATED | doctor_account_active_v1 | doctor_name, lab_name, portal_url | Lab admin activates a doctor account |

*Doctor dashboard (patient orders)*

| Trigger Type | Suggested Template | Variables | When Sent |
|---|---|---|---|
| ORDER_RECEIVED | order_received_v1 | doctor_name, patient_name, order_id, product | New order from this doctor |
| ORDER_IN_PRODUCTION | order_in_production_v1 | doctor_name, patient_name, order_id, est_completion | Order moves to production |
| ORDER_READY | order_ready_v1 | doctor_name, patient_name, order_id, product | Order completed/ready |
| ORDER_SHIPPED | order_shipped_v1 | doctor_name, patient_name, order_id, tracking_info | Order shipped/dispatched |
| ORDER_DELIVERED | order_delivered_v1 | doctor_name, patient_name, order_id | Delivery confirmed |
| ORDER_DELAYED | order_delayed_v1 | doctor_name, patient_name, order_id, new_due_date, reason | Order misses due date |
| INVOICE_GENERATED | invoice_generated_v1 | doctor_name, invoice_number, amount, payment_link | New invoice created |
| PAYMENT_RECEIVED | payment_received_v1 | doctor_name, invoice_number, amount, balance | Payment recorded |

Example body (`order_ready_v1`): *"Hi Dr. &#123;&#123;1&#125;&#125;, great news! The &#123;&#123;4&#125;&#125; for your patient &#123;&#123;2&#125;&#125; (Order #&#123;&#123;3&#125;&#125;) is ready. Please arrange pickup or we'll schedule delivery. Thank you for choosing our lab!"*

**4.3 Configuration**

Per-lab setup checklist: create an Interakt account and connect the WhatsApp Business number; obtain the API key from Interakt; enter it in EpikLab Settings → WhatsApp → API Key; enable the notifications toggle; create templates in the Interakt dashboard for each event; await Meta approval (utility templates usually within minutes); enter approved template names in EpikLab; click **Sync Templates** (status should show "Synced"); add contacts and toggle opt-in consent; send a test message to verify end-to-end.

### Non-functional

- Consent-first: no messages without explicit opt-in; consent date tracked; no messages to non-opted-in contacts.
- Queue processing every minute respecting `rate_limit_per_hour`, with retry (max 3 attempts).
- Each WhatsApp Business Account has its own template namespace; template names lowercase with underscores, unique within an account.

## 5. User stories / flows

Message flow:

1. A workflow event occurs (e.g., an order transferred between departments).
2. The controller emits the event via `whatsappEmitter`.
3. The listener checks whether WhatsApp is active for the lab and whether an API key is configured.
4. The listener looks up the approved template by `trigger_type`.
5. The listener retrieves the recipient phone number and country code.
6. `utils/whatsapp.js` sends the message via the Interakt API using the lab's own API key.
7. The result is logged (future: stored in a message-log table).

## 6. Success metrics

| Metric | Target | Measurement |
|---|---|---|
| Message delivery rate | &gt;95% | Interakt webhook delivery receipts |
| Template approval rate | &gt;90% on first submit | Interakt dashboard stats |
| Doctor portal adoption | &gt;50% of linked doctors log in within 30 days | Login analytics |
| Order notification opt-in | &gt;70% of doctors opt in | `WhatsappContact.opt_in_status` |
| Reduced manual follow-up | 50% reduction in calls/texts to doctors | Lab admin feedback survey |

## 7. Open questions & risks

| Risk | Impact | Mitigation |
|---|---|---|
| Template rejected by Meta | Notifications blocked for that event | Follow Meta guidelines strictly; use Utility category for order updates |
| Interakt rate limits exceeded | Messages delayed/dropped | Queue processor with rate limiting; monitor usage vs plan |
| Doctor number not on WhatsApp | Message fails silently | Validate WhatsApp presence via Interakt; fall back to SMS via AWS SNS |
| GDPR/consent compliance | Legal risk if messaging without consent | Opt-in toggle per contact; consent date tracked |
| Interakt API downtime | All WhatsApp messages fail | Queue for retry; email fallback for critical notifications |

## Implementation plan

| Phase | Scope | Duration | Dependencies |
|---|---|---|---|
| Phase 1 | Backend event emitters — add order/doctor trigger types to `whatsappEmitter.js`; emit from order/workflow/shipment/invoice/doctorAuth controllers; update `whatsappListeners.js`; add doctor/clinic phone lookup | 2–3 days | None |
| Phase 2 | Frontend template mapping — add trigger types to `TRIGGER_DEFINITIONS` in `WhatsappTemplatesManager.tsx`, grouped by category; variable hints; per-row "Send Test" | 1 day | Phase 1 |
| Phase 3 | Doctor login portal — auth endpoints (register, login, OTP, reset); emit DOCTOR_* events; doctor dashboard | 3–5 days | Doctor portal design/UX |
| Phase 4 | Order lifecycle notifications — emit ORDER_* and billing events (ORDER_DELAYED via cron) | 2–3 days | Phase 1 + Phase 3 |
| Phase 5 | Queue & rate limiting — implement `whatsappQueueProcessor.js` cron, DB queue, per-hour rate limit, retry (max 3), message log | 1–2 days | Phase 1 |
| Testing & QA | — | 2 days | All phases |

Total estimated timeline: 2–3 weeks.

## Database changes

**New table: `whatsapp_message_log`**

| Column | Type | Description |
|---|---|---|
| id | UUID (PK) | Primary key |
| lab_id | UUID (FK) | Lab reference |
| template_id | UUID (FK) | WhatsApp template used |
| trigger_type | VARCHAR(50) | Event that triggered the message |
| recipient_phone | VARCHAR(20) | Recipient phone number |
| recipient_type | ENUM | user, doctor, clinic, patient |
| recipient_id | UUID | Reference to recipient record |
| variables | JSON | Template variable values sent |
| status | ENUM | queued, sent, delivered, failed |
| interakt_message_id | VARCHAR(100) | Interakt API response message ID |
| error_message | TEXT | Error details if failed |
| attempts | INTEGER | Number of send attempts |
| sent_at | TIMESTAMP | When message was actually sent |
| created_at | TIMESTAMP | When message was queued |

**Modify `whatsapp_templates`**: add new `trigger_type` enum values for all doctor and order-lifecycle events.

## API endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /whatsapp/config | Retrieve WhatsApp configuration for the lab |
| PUT | /whatsapp/config | Save/update WhatsApp API key and settings |
| GET | /whatsapp/templates | List all templates for the lab |
| POST | /whatsapp/templates/sync | Upsert templates (sets status to approved) |
| GET | /whatsapp/contacts | Paginated contact list with search |
| PATCH | /whatsapp/contacts/:id/opt-in | Toggle opt-in status for a contact |
| POST | /whatsapp/send-test | Send a test message to a phone number |
| POST | /whatsapp/send-test-email | Send a test email (HTML formatted) |

## Component reference

| Component | File Path | Purpose |
|---|---|---|
| WhatsApp Config Model | models/whatsappConfig.js | Per-lab API key, provider, rate limit, active status |
| WhatsApp Template Model | models/whatsappTemplate.js | Template name mapped to trigger_type per lab |
| WhatsApp Contact Model | models/whatsappContact.js | Contact opt-in status, phone, country code |
| WhatsApp Controller | controllers/whatsappController.js | Config CRUD, template sync, send test, contacts |
| Message Sender | utils/whatsapp.js | Interakt API calls (send message, add user) |
| Event Emitter | events/whatsappEmitter.js | EventEmitter for WORK_ASSIGNED, WORKFLOW_TRANSFER |
| Event Listener | events/whatsappListeners.js | Handles events, looks up config/template, sends |
| Queue Processor | cron/whatsappQueueProcessor.js | Rate-limited batch processing (currently stub) |

> Note: Per-lab Interakt API keys are credentials — store them only in the secrets manager / encrypted config, never in source or docs.

## Changelog

- 2026-03-21 — Imported from EpikLab_WhatsApp_Notifications_PRD(1).docx.
