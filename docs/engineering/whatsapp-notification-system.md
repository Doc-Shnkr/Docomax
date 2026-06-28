---
title: "WhatsApp Notification System Design"
sidebar_label: "WhatsApp Notification System"
last_update:
  date: 2026-03-05
  author: KB import
---

# WhatsApp Notification System Design

*Source: 2026-03-06_ENG-WhatsApp Notification System Design for EpikLab.pdf · Last edited: 2026-03-05*

This document describes the WhatsApp notification system for EpikLab, enabling automated messaging for key workflow events across dental lab operations. For product scope, templates, and the Interakt-specific rollout, see [PRD: EpikLab WhatsApp Notifications](/prd/prd-epiklab-whatsapp-notifications).

## Notification triggers

### High priority

**1. Workflow transfer** — when an order moves between departments (Plaster → Ortho → Metal → etc.).
Recipients: assigned technician, department head, optionally the clinic.
Example: *"Order #ORD-2024-156 has moved to CAD-CAM department. Next action: 3D scan review by 3pm today."*

**2. Work assignment** — when a job is assigned or reassigned to a technician.
Recipients: assigned technician.
Example: *"New job assigned: Crown for patient Rahul M. (Order #ORD-2024-156). Due: Dec 20. View details in app."*

**3. Query raised** — when someone raises a question about an order (Lab → Clinic for clarification, or Clinic → Lab for questions).
Example: *"Query on Order #ORD-2024-156: Shade confirmation needed for upper right molar. Please respond in app."*

### Medium priority

**4. Monthly ledger** — a monthly financial summary sent to the clinic owner/admin.
Example: *"December 2024 Statement: Total orders: 45 | Amount due: ₹87,500 | Payments received: ₹62,000 | Balance: ₹25,500. View full ledger in portal."*

### Additional recommended triggers

| Trigger | Recipients | Priority |
|---|---|---|
| Order Received | Clinic confirmation | High |
| Order Ready for Dispatch | Clinic, Doctor | High |
| Shipment Tracking Update | Clinic, Doctor, Patient | High |
| Payment Received (acknowledgment) | Clinic | Medium |
| Invoice Generated | Clinic | Medium |
| Order Delayed | Clinic + reason | Medium |
| Quality Check Failed | Lab admin, Technician | Medium |
| Daily Work Summary | Technicians (morning brief) | Low |
| Overdue Payment Reminder | Clinic | Low |

## Database schema additions

| # | Table | Key Columns |
|---|---|---|
| 1 | lab_whatsapp_config | labId, provider (Twilio/Meta), apiKey (encrypted), phoneNumberId, businessAccountId, isActive, rateLimitPerHour |
| 2 | whatsapp_contacts | labId, entityType (user/clinic/doctor), entityId, phoneNumber, countryCode, optInStatus, consentDate, locale |
| 3 | whatsapp_templates | labId, triggerType, templateName, messageBody, variables[], status (pending/approved), metaTemplateId |
| 4 | notification_preferences | labId, entityType, entityId, triggerType, channels[] (whatsapp/email/app), isEnabled, quietHoursStart/End |
| 5 | notification_queue | id, labId, triggerType, recipientPhone, payload, status (queued/sent/failed), retryCount, sentAt, errorMessage |

> The `apiKey` in `lab_whatsapp_config` is stored encrypted. Credentials must never be committed to source or exposed in logs.

## Message templates (WhatsApp Business approved)

Templates must be pre-approved by Meta. Sample formats:

| Trigger | Template |
|---|---|
| Workflow Transfer | Hi &#123;&#123;1&#125;&#125;, Order #&#123;&#123;2&#125;&#125; moved to &#123;&#123;3&#125;&#125;. Action: &#123;&#123;4&#125;&#125;. EpikLab |
| Work Assignment | New assignment: &#123;&#123;1&#125;&#125; for &#123;&#123;2&#125;&#125;. Due: &#123;&#123;3&#125;&#125;. Order #&#123;&#123;4&#125;&#125;. - EpikLab |
| Query Raised | Query on Order #&#123;&#123;1&#125;&#125;: &#123;&#123;2&#125;&#125;. Reply needed. View: &#123;&#123;3&#125;&#125; |
| Monthly Ledger | &#123;&#123;1&#125;&#125; Statement: Orders: &#123;&#123;2&#125;&#125; |
| Order Ready | Order #&#123;&#123;1&#125;&#125; ready for dispatch. &#123;&#123;2&#125;&#125; items. Track: &#123;&#123;3&#125;&#125; |

## Admin configuration UI

The Settings page has five sections:

1. **Provider Setup** — select provider (Twilio WhatsApp / Meta Business API), secure API credential input, a test-message button, and a connection-status indicator.
2. **Template Manager** — list templates by trigger type; create/edit with variable placeholders; preview with sample data; show Meta approval status.
3. **Contact & Consent Manager** — view all registered phone numbers; opt-in/opt-out status; consent-date audit trail; bulk import.
4. **Notification Preferences** — a matrix of Triggers × Recipient Types with per-combination toggles, plus quiet-hours configuration (e.g., no messages 10pm–7am).
5. **Delivery Monitoring** — queue-status dashboard; recent sends with delivery status; failed messages with retry; analytics (sent/delivered/read rates).

## Technical approach

```mermaid
flowchart TD
  EV[Workflow event: status change / assignment / query] --> HOOK[Event hook]
  HOOK --> Q[notification_queue]
  Q --> PROC[Queue processor with rate limiting]
  PROC --> CONSENT{Opted in?}
  CONSENT -- no --> SKIP[Skip / no message]
  CONSENT -- yes --> ADAPTER[Provider adapter]
  ADAPTER --> TWILIO[Twilio API]
  ADAPTER --> META[Meta API]
  TWILIO --> OK{Sent?}
  META --> OK
  OK -- success --> SENT[status = sent]
  OK -- failure --> FB[Fallback: in-app notification]
```

1. **Event-driven architecture** — hook into existing workflow events (order status change, assignment, query creation) to trigger notifications.
2. **Queue processing** — notifications go into a queue, processed with rate limiting to respect WhatsApp limits.
3. **Provider abstraction** — support both Twilio and Meta APIs through an adapter pattern.
4. **Fallback system** — if WhatsApp fails, fall back to an in-app notification.
5. **Consent first** — no messages without explicit opt-in; an easy opt-out mechanism is provided.

## Related docs

- [PRD: EpikLab WhatsApp Notifications](/prd/prd-epiklab-whatsapp-notifications) — Interakt rollout, fixes applied, full template catalog, message log schema.
- [EpikLab Technical Specification & Schema](/engineering/epiklab-technical-spec)
