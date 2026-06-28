---
title: "EpikVoice"
sidebar_label: "EpikVoice"
last_update:
  date: 2026-04-14
  author: KB import
---

# EpikVoice

## What it is

EpikVoice is a voice-based AI assistant for dental clinics. It handles inbound and outbound phone calls, captures voice prescriptions and clinical notes, and generates post-visit consultation summaries. Inbound calls cover patient-initiated queries such as appointments, costs, and FAQs; outbound calls cover AI-initiated follow-ups, reminders, and sales campaigns. The clinical side transcribes and structures doctor speech into prescriptions and clinical notes, then syncs them into the Epikdoc CRM. Telephony is powered by Exotel virtual numbers, deployed either as a dedicated number per clinic or a single shared number with AI-based clinic-identification routing.

## Who it's for

- **Patients** — call the clinic to book, reschedule, or ask about costs and treatments, and receive confirmations and summaries via SMS/WhatsApp.
- **Front-desk staff** — offload routine call handling so the AI books appointments 24/7 and only escalates when needed.
- **Dentists** — dictate prescriptions and clinical notes by voice instead of typing, and review AI-generated summaries before they go out.
- **Clinic owners / operations** — run outbound follow-up and sales campaigns and track call success, conversion, and follow-up gaps from a dashboard.

## Key capabilities

- **Inbound AI dialer** — Exotel call landing, caller identification (Truecaller, Exotel CID, CRM data), NLU-based intent detection (booking, cost, cancel, info), real-time appointment query/update against the Epikdoc CRM, cost enquiry responses, rescheduling, fallback to a human after two failed attempts, full call logging, and post-call SMS/WhatsApp summaries.
- **Outbound call automation** — campaign scheduler for missed appointments, follow-ups and offers; a custom script engine with dynamic personalization (name, last visit, pending treatments); feedback collection; sales campaign mode; consent and opt-out handling (DND detection); call-status sync with retries; and CRM updates.
- **Voice prescription & clinical note transcription** — speech-to-text (Whisper / AssemblyAI / Google STT), optional real-time dictation, voice-command recognition, medical-language optimization (drug names, dosages, dental terminology), structured prescription output, clinical note fields, doctor correction, one-click CRM save, and PDF export.
- **Consultation summary generation** — AI-generated summaries (visit date, complaint, diagnosis, treatment plan, next visit) drawn from notes, transcript, and history; optional multi-language output (English + Hindi/regional); doctor review before send; distribution via SMS/WhatsApp/email; and history logging in the CRM.
- **Telephony architecture** — dedicated number per clinic, or a shared central number with a "which clinic are you trying to reach?" prompt and AI/DTMF routing.

## Related docs

- [PRD: EpikVoice](/prd/prd-epikvoice)

---

*Source: 2025-04-25_Epikvoice requirement.docx, 2026-04-14_EpikVoice_Dev_Tasks_1.docx · Last edited: 2026-04-14*
