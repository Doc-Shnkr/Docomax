---
title: "PRD: Patient LLM"
sidebar_label: "Patient LLM"
last_update:
  date: 2025-05-09
  author: KB import
---

# PRD: Patient LLM

| | |
|---|---|
| **Status** | <span className="status-badge status-draft">Draft</span> |
| **Product** | Patient LLM |
| **Owner** | Doc / EpikDoc |
| **Last edited** | 2025-05-09 |
| **Source** | EpikDoc ChatGPT Diagnosis Flow.docx; EpikDoc Website Content First Draft.docx; EpikDoc User Research Questionnaire.docx (secondary) |

## 1. Problem

Patients with a dental concern often have no easy, trusted way to understand what might be wrong or how urgent it is before committing to a clinic visit. Fear, inconvenience, and lack of a trusted second opinion lead to delayed care. Patient LLM gives patients a guided AI-dentist chat that classifies their concern, asks structured questions, optionally interprets an uploaded X-ray via the BackupDoc imaging AI, and returns a layman-friendly differential with urgency — then converts them into a paid teleconsultation with a licensed dentist.

## 2. Goals & non-goals

**Goals**

- Let a patient describe a dental concern and receive the most likely conditions, with likelihood and urgency, in plain language.
- Use BackupDoc X-ray analysis (when an image is provided) to improve the quality of the AI reasoning.
- Present a trusted, unbiased second opinion that builds confidence and reduces hesitation.
- Convert engaged patients into a ₹499 licensed teleconsultation.
- Preserve patient privacy: uploaded images are not stored or shared.

**Non-goals**

- Provide a definitive diagnosis or replace a licensed dentist; output is framed as "what we suspect" with a consult CTA.
- Show raw X-ray labels to the patient — the heatmap is shown without textual labels, and image labels are used only for internal reasoning.

## 3. Users & use cases

**Primary persona — patient:** someone with a dental concern who wants clarity and a trusted opinion before visiting a clinic.

**Secondary persona — dentist:** receives informed patients through the teleconsultation CTA; AI is positioned as visual diagnostic support, not a replacement for clinical judgment (per the website draft).

**Core flow (concern → diagnosis → consult):**

1. Patient enters concern ("What's bothering your teeth today?"); system classifies as Pain, Soft Tissue, or Cosmetic (free text classified via rules/GPT tagger, or buttons; an "unclear" path re-asks).
2. Structured questions per branch — e.g., for Pain: location, pain quality, triggers, duration/timing, swelling/fever, previous treatment, medical history.
3. If Pain, optional X-ray upload (OPG or IOPAR; JPG/PNG/PDF), framed as optional and private.
4. BackupDoc analyzes the image, returning findings with confidence scores; only findings ≥30% confidence inform the prompt; a color-coded heatmap is generated without labels.
5. A structured case summary (symptoms + BackupDoc findings) is compiled.
6. A GPT prompt ("You are EpikDoc AI … integrated with BackupDoc") returns the top 3 likely conditions, each with name, estimated likelihood, layman reasoning, and urgency (Immediate / Can Wait).
7. The differential plus the label-free heatmap is shown, with a teleconsultation CTA.

**User research insights (secondary source — User Research Questionnaire, 2023-12-21):**

The questionnaire frames EpikDoc as a patient-centric AI telehealth/telemedicine platform and probes the questions Patient LLM must answer well:

- **Will patients trust AI to guide them?** It directly asks whether respondents would be comfortable using an AI system to recommend doctors based on medical needs (Yes/No/Unsure) — confirming AI trust and acceptance as an open design question.
- **What do patients prioritize in a telehealth service?** Ranked priorities include quality of doctors, ease of use, cost, availability of specialists, and privacy/security — privacy and ease of use are recurring themes that align with the flow's privacy reminder and guided, low-friction intake.
- **Feature importance** is rated across quality of doctors, ease of booking, user-friendly interface, AI-powered doctor recommendations, and follow-up care/reminders — reinforcing the consult-booking CTA and follow-up loop.
- **Device and usage context** — frequency of digital-healthcare use and devices used (smartphone, tablet, laptop) inform a mobile-first, low-friction experience.
- **Design and accessibility** — visual design importance and accessibility needs are surveyed, relevant to how the diagnosis and heatmap are presented.

> TODO(owner): the questionnaire is a research instrument, not results; fold in actual response data when available to validate the AI-trust, privacy, and pricing assumptions above.

## 4. Requirements

### Functional

- **Concern intake & classification** — free-text or button entry; classify into pain / soft_tissue / cosmetic; handle unclear input by re-prompting.
- **Structured questions** — branch-specific question sets for pain, soft tissue, and cosmetic.
- **Optional X-ray upload** — accept JPG/PNG/PDF (OPG/IOPAR), triggered when the concern is pain; presented as optional.
- **BackupDoc integration** — send image to BackupDoc API; extract findings with confidence scores; filter to ≥30% confidence; generate a color-coded heatmap without textual labels.
- **Case compilation** — assemble structured case summary (demographics, complaint, triggers, timing, swelling, history, medical, BackupDoc findings).
- **GPT differential** — return top 3 conditions, each with condition name, likelihood (%), brief layman reasoning, and urgency (Immediate / Can Wait); instructed not to mention image labels.
- **Output & CTA** — display the differential, the label-free heatmap, and a "Book a certified EpikDoc consult for ₹499" CTA.
- **Privacy messaging** — display that the image is never stored or shared and is analyzed securely.

### Non-functional

- **Privacy** — uploaded images not stored or shared; analyzed securely and shown only to the patient.
- **Confidence threshold** — only BackupDoc labels at ≥30% confidence are used to inform the prompt.

> TODO(owner): define non-functional targets for latency, image-handling security/compliance (DPDP/HIPAA), and model-output safety/guardrails. The website draft cites HIPAA/GDPR alignment for the broader platform; confirm it applies to this flow.

## 5. User stories / flows

- As a **patient**, I want to describe my dental pain in chat and answer a few guided questions so that I get a clear sense of what might be wrong.
- As a **patient**, I want to optionally upload my X-ray and know it stays private so that the assessment is more accurate without risking my data.
- As a **patient**, I want plain-language conditions with urgency so that I know whether to act now or wait.
- As a **patient**, I want a clear path to confirm with a real dentist so that I can get a certified opinion.

## 6. Success metrics

> TODO(owner): no metrics are defined in the source. Suggested candidates to baseline and target: flow completion rate, X-ray upload rate, consult (₹499) conversion rate, and patient-reported trust/satisfaction.

## 7. Open questions & risks

- **Clinical safety/liability** — AI differential is suggestive, not diagnostic; ensure messaging and guardrails prevent over-reliance.
- **AI trust** — user research treats willingness to accept AI recommendations as unresolved; validate with response data.
- **Privacy guarantees** — "never stored or shared" must hold technically end-to-end, including BackupDoc processing.
- **Confidence threshold tuning** — the ≥30% cutoff for using BackupDoc findings needs validation.
- **Positioning vs. XRayIQ/BackupDoc** — clarify the boundary between the consumer second-opinion flow and the screening/imaging products.

## Changelog

- 2025-05-09 — Imported from EpikDoc ChatGPT Diagnosis Flow.docx and EpikDoc Website Content First Draft.docx, with user research insights from EpikDoc User Research Questionnaire.docx.
