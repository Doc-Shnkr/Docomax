---
title: "ADR-0004: EpikLab WhatsApp notifications — event-driven queue with provider abstraction (Twilio / Meta)"
sidebar_label: "0004 — WhatsApp notifications"
last_update:
  date: 2026-03-06
  author: KB import
---

# ADR-0004: EpikLab WhatsApp notifications — event-driven queue with provider abstraction (Twilio / Meta)

| | |
|---|---|
| **Status** | <span className="status-badge status-review">Proposed</span> |
| **Date** | 2026-03-06 |
| **Deciders** | Doc / EpikDoc engineering |
| **Supersedes** | — |
| **Superseded by** | — |
| **Source** | ENG-WhatsApp-Notification-System-Design |

## Context
EpikLab needs automated WhatsApp messaging for key dental-lab workflow events — workflow transfers between departments, work assignments, queries raised between lab and clinic, monthly ledgers, and order/dispatch/payment updates. WhatsApp is the appropriate channel for Indian lab/clinic users, but it carries hard constraints: messages must use **pre-approved Meta Business templates**, providers impose **rate limits**, and recipients must give **explicit opt-in consent**.

The design document reads as a forward-looking system design (new tables, new admin UI, proposed technical approach) rather than a record of shipped code, so this ADR is recorded as **Proposed**. The deployment guide also lists the WhatsApp work as out of scope for V3 and on a separate branch (the `credits/0006` WhatsApp migration is explicitly excluded from the V3 cutover).

## Decision
Deliver WhatsApp notifications as an **event-driven, queued system with a provider-abstraction layer**:

1. **Event-driven triggers** — hook into existing workflow events (order status change, assignment, query creation) to enqueue notifications.
2. **Queue processing** — notifications are written to a `notification_queue` table and processed with rate limiting to respect WhatsApp/provider limits; failures carry `retryCount` and `errorMessage`.
3. **Provider abstraction (adapter pattern)** — support both **Twilio WhatsApp** and the **Meta Business API** behind a common adapter; the active provider and credentials are stored per-lab in `lab_whatsapp_config` (provider, encrypted apiKey, phoneNumberId, businessAccountId, rateLimitPerHour).
4. **Approved templates** — all message bodies use Meta-approved templates with numbered variable placeholders, tracked in `whatsapp_templates` (triggerType, messageBody, variables, status pending/approved, metaTemplateId).
5. **Consent first** — no message is sent without explicit opt-in; `whatsapp_contacts` records optInStatus, consentDate and locale, and `notification_preferences` controls per-trigger / per-recipient channels and quiet hours.
6. **Fallback** — if WhatsApp delivery fails, fall back to in-app notification.

Supporting database additions: `lab_whatsapp_config`, `whatsapp_contacts`, `whatsapp_templates`, `notification_preferences`, `notification_queue`. An admin configuration UI provides provider setup, template manager, contact/consent manager, notification preferences matrix, and a delivery-monitoring dashboard.

## Consequences

**Positive**
- Provider abstraction avoids lock-in to a single BSP and allows switching between Twilio and Meta per lab.
- Queue + rate limiting decouples bursty workflow events from provider limits and gives retry/observability.
- Consent-first design and quiet hours support DPDP-style compliance and reduce opt-out / spam risk.
- In-app fallback means a WhatsApp failure does not silently drop a notification.

**Negative / trade-offs**
- Two provider integrations and an adapter layer add implementation and maintenance surface.
- Every message template must be pre-approved by Meta, adding lead time before new triggers can ship.
- Per-lab credential storage requires encryption-at-rest and careful secret handling.
- The work is sequenced after V3 (separate branch/deployment), so notification features lag the core platform.

## Alternatives considered
- **Single provider (Twilio only or Meta only)** — implicitly rejected; the design mandates an adapter that supports both. Rationale for supporting both rather than one is not elaborated.

> TODO(owner): the choice to defer WhatsApp to a separate branch/deployment, and whether Meta or Twilio is the launch provider, is design-stage only — confirm the implemented decision.

## Changelog
- 2026-03-06 — Recorded from ENG-WhatsApp-Notification-System-Design (triggers, schema additions, provider abstraction, queue, consent, fallback).
