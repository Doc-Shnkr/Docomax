---
title: "PRD: EpikVoice"
sidebar_label: "EpikVoice"
last_update:
  date: 2026-04-14
  author: KB import
---

# PRD: EpikVoice

| | |
|---|---|
| **Status** | <span className="status-badge status-draft">Draft</span> |
| **Product** | EpikVoice |
| **Owner** | Doc / EpikDoc |
| **Last edited** | 2026-04-14 |
| **Source** | Epikvoice requirement.docx; EpikVoice_Dev_Tasks_1.docx |

## 1. Problem

Clinics depend on front-desk staff to answer inbound calls (appointments, costs, FAQs), to chase follow-ups and reminders, and to document consultations. This is staff-intensive, limited to working hours, and leaves revenue on the table when follow-ups are missed. Documentation by typing is slow and error-prone, especially for prescriptions and dental terminology. EpikVoice addresses this with a voice-based AI assistant that handles inbound and outbound calls, transcribes and structures clinical speech, and generates consultation summaries, all synced to the Epikdoc CRM.

## 2. Goals & non-goals

**Goals**

- Handle inbound patient queries (appointments, costs, FAQs) 24/7 and reduce staff dependency.
- Convert follow-ups into revenue and ensure no patient is lost via outbound automation.
- Speed up and improve accuracy of clinical documentation through voice prescriptions and notes.
- Improve patient experience and doctor efficiency via AI-generated consultation summaries.
- Log all call intents, transcripts, actions, and outcomes into the Epikdoc CRM.

**Non-goals**

> TODO(owner): explicit non-goals are not stated in the source. Confirm scope boundaries (e.g., languages supported at launch, real-time live dictation vs. post-hoc transcription, payment collection over voice).

## 3. Users & use cases

Primary personas and the jobs they hire EpikVoice for:

- **Patient** — calls to book, reschedule, cancel, or ask about cost/treatment; receives SMS/WhatsApp confirmation and summaries.
- **Front-desk staff** — offloads routine inbound calls; receives escalations when the AI fails twice.
- **Dentist** — dictates prescriptions and clinical notes; reviews and corrects AI summaries before they are sent.
- **Clinic owner / operations** — runs outbound follow-up and sales campaigns; reviews call success, conversion, and follow-up-gap dashboards.

Representative use cases:

- Inbound: patient calls → call lands via Exotel → AI/IVR handles query → action logged or routed → SMS/WhatsApp confirmation.
- Outbound: CRM triggers a follow-up → AI bot calls patient → interacts per script → confirms or logs intent → updates CRM.
- Voice Rx: doctor speaks during/after consultation → voice captured → transcribed and structured → synced to CRM.
- Summary: consultation ends → AI analyzes transcript and patient data → generates short summary → shared with patient and doctor.

## 4. Requirements

### Functional

**Inbound dialer**

- Exotel integration: map virtual numbers to clinics and pass metadata to the EpikVoice engine.
- Caller identification using Truecaller, Exotel CID, and CRM data.
- Clinic routing for the shared-line option: prompt "Which clinic are you trying to reach?" and match against a predefined list.
- NLU intent detection (booking, cost, cancel, info).
- Appointment management: query and update appointments in real time via the Epikdoc CRM.
- Cost enquiry: read treatment pricing from the CRM and respond.
- Rescheduling: suggest the next available slot, update the CRM, and notify the patient.
- Fallback to human: after two failed attempts, route to live staff or voicemail.
- Call logging: save all call intents, transcripts, and actions into Epikdoc.
- SMS/WhatsApp summary: send booking confirmation or summary post-call.

**Outbound call automation**

- Outbound call scheduler for campaigns (missed appointments, follow-ups, sales offers).
- Custom script engine to define voicebot flows.
- Dynamic personalization (patient name, last visit date, pending treatments).
- Feedback collection (e.g., "Press 1 for Yes").
- Sales campaign mode (offer services such as aligners, explain benefits, book interest).
- Consent and opt-out: auto-detect DND / opt-outs to avoid spam.
- Call status sync: track answered, rejected, voicemail; retry on failure.
- CRM updates: log outcomes into the patient profile.
- Dashboard reports: call success rates, conversion, and follow-up gaps.

**Voice prescription & clinical note transcription**

- Speech-to-text via Whisper / AssemblyAI / Google STT.
- Optional real-time dictation while speaking with the patient.
- Voice-command recognition (e.g., "Prescription starts" to separate content blocks).
- Medical-language optimization for drug names, dosages, and medical/dental abbreviations.
- Prescription structuring (e.g., "Amoxycillin 500mg twice a day for 5 days" → structured format).
- Clinical note fields: chief complaint, diagnosis, advised treatment.
- Doctor correction (manual edit after voice-to-text).
- One-click CRM save into the correct patient record.
- Export/print as PDF Rx.

**Consultation summary generation**

- Summary components: visit date, complaint, diagnosis, treatment plan, next visit.
- Auto-generated from clinical notes, voice transcript, and past data.
- Optional multi-language output (English + Hindi/regional).
- Doctor review before send.
- Distribution via SMS, WhatsApp, or email.
- History logging in the CRM for continuity of care.

### Non-functional

- **Telephony architecture** — support two deployment models: dedicated Exotel number per clinic (direct routing, higher monthly cost) or shared central number (AI/DTMF clinic routing, cost-efficient for multi-clinic scale).
- **Accuracy** — transcription tuned for dental/medical terminology (see implementation scope below).

> TODO(owner): define non-functional targets for latency, call concurrency, availability, and DPDP/data-privacy and consent handling for call recordings and transcripts.

## 5. User stories / flows

- As a **patient**, I want to call the clinic at any hour and book or reschedule by voice so that I don't depend on front-desk availability.
- As a **patient**, I want a confirmation or summary on SMS/WhatsApp after the call so that I have a record.
- As a **clinic**, I want the AI to call patients with missed appointments or pending treatments so that follow-ups convert to visits.
- As a **dentist**, I want to dictate a prescription and have it structured and saved to the patient record with one click so that documentation is faster and more accurate.
- As a **dentist**, I want to review the AI summary before it is sent to the patient so that I can correct errors.

## 6. Implementation / scope — clinical notes pipeline (Apr 2026 dev brief)

The April 2026 developer task brief defines three targeted improvements to the EpikVoice clinical notes pipeline. All changes are in the backend file `clinical_notes/views.py` (class `RecordClinicalNotesView`, lines ~144–227). No schema changes, no new dependencies, no new environment variables. Risk level stated as zero; standard deploy, no migration. Total estimated effort: ~30 minutes.

| # | Task | File | Priority | Effort |
|---|---|---|---|---|
| 1 | Upgrade GPT model `gpt-4` → `gpt-4o` | `clinical_notes/views.py` | Immediate | 5 min |
| 2 | Add dental vocabulary prompt to the Whisper transcription call | `clinical_notes/views.py` | Immediate | 10 min |
| 3 | Add regex post-processing to fix hyphenated FDI tooth numbers | `clinical_notes/views.py` | High | 15 min |

- **Task 1** — change `model="gpt-4"` to `model="gpt-4o"` in the `client.chat.completions.create()` call. Rationale: faster, cheaper, and better at structured JSON extraction; same API contract and response format.
- **Task 2** — pass a `prompt` (a `WHISPER_DENTAL_PROMPT` constant) into the `client.audio.transcriptions.create()` call. Whisper's prompt parameter acts as a vocabulary primer, biasing the model to spell and format the full FDI tooth-number list (11–48) and dental terminology correctly. Fixes roughly 90% of cases at the source.
- **Task 3** — add a `normalize_tooth_numbers()` helper that runs after transcription and before the GPT structuring call, converting forms like "2-1", "2 1", "3-6" into "21", "36". The regex only matches valid FDI patterns (quadrants 1–4, teeth 1–8) and is the safety net for the remaining ~10%.

Tasks 2 and 3 are belt-and-suspenders: neither alone is fully reliable.

**Verification checklist:**

1. Record "caries on tooth 26, RCT planned for tooth 36" → transcript shows 26 and 36, not 2-6 / 3-6.
2. Confirm the GPT call logs `gpt-4o`, not `gpt-4`.
3. Record a note with "periapical" or "furcation" → transcribed correctly.
4. Record a note mentioning teeth 11 and 21 → JSON output shows 11 and 21, not 1-1 / 2-1.

> Note: the brief instructs developers to ping the product team on Slack before making any changes beyond its scope.

## 7. Success metrics

The source describes dashboard reporting on **call success rates, conversion, and follow-up gaps** for outbound campaigns.

> TODO(owner): add baselines and targets (e.g., % inbound calls resolved without human handoff, no-show reduction, follow-up conversion rate, transcription accuracy on dental terms).

## 8. Open questions & risks

- Languages supported at launch (English-only vs. Hindi/regional for summaries and conversations).
- Consent, DND, and data-privacy handling for call recordings and transcripts under applicable regulations.
- Real-time live dictation feasibility vs. post-consultation transcription.
- Cost trade-off between dedicated per-clinic numbers and a shared routed number at scale.

> TODO(owner): confirm and expand the above; the source does not enumerate explicit risks.

## Changelog

- 2026-04-14 — Imported from Epikvoice requirement.docx and EpikVoice_Dev_Tasks_1.docx.
