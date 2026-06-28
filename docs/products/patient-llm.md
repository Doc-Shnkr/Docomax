---
title: "Patient LLM"
sidebar_label: "Patient LLM"
last_update:
  date: 2025-05-09
  author: KB import
---

# Patient LLM

## What it is

Patient LLM is EpikDoc's consumer-facing AI-dentist / second-opinion experience. A patient describes what is bothering their teeth in a chat interface; the system classifies the concern (pain, soft tissue, or cosmetic), asks structured follow-up questions, and optionally accepts a dental X-ray (OPG or IOPAR). When an X-ray is uploaded, it is analyzed by the BackupDoc imaging AI, whose findings (above a confidence threshold) are fed into a GPT-based reasoning prompt. The assistant returns the top likely dental conditions in layman's terms with likelihood and urgency, shows a color-coded X-ray heatmap, and presents a call-to-action to book a licensed teleconsultation. It positions AI diagnostics as a trusted, unbiased second opinion rather than a replacement for clinical judgment.

> TODO(owner): confirm the live product name and whether "Patient LLM" is the canonical brand for this consumer second-opinion flow.

## Who it's for

- **Patients** — people who want clarity on a dental concern, fear or want to avoid an unnecessary clinic visit, or want a trusted second opinion before deciding on treatment.
- **Dentists** — receive informed patients via the teleconsultation CTA and use AI as visual diagnostic support without replacing their judgment.

## Key capabilities

- **Guided symptom intake** — free-text or button-based concern entry, classified into pain, soft tissue, or cosmetic, with branch-specific structured questions.
- **Optional X-ray upload** — accepts JPG/PNG/PDF of OPG or IOPAR images, presented as optional and private.
- **BackupDoc image analysis** — detects conditions with confidence scores (e.g., caries, periapical lesion, bone loss), uses only findings at or above the confidence threshold, and produces a color-coded heatmap without textual labels.
- **GPT-based differential diagnosis** — compiles patient case plus image findings into a structured prompt and returns the top likely conditions, each with name, estimated likelihood, layman-friendly reasoning, and urgency.
- **Consult conversion** — displays the visual heatmap and a teleconsultation CTA to connect the patient with a licensed EpikDoc dentist.
- **Privacy assurance** — messaging that the uploaded image is analyzed securely and shown only to the patient.

## Related docs

- [PRD: Patient LLM](/prd/prd-patient-llm)
- [XRayIQ](/products/xrayiq)

---

*Source: 2025-05-09_EpikDoc ChatGPT Diagnosis Flow.docx, 2025-03-19_EpikDoc Website Content First Draft.docx · Last edited: 2025-05-09*
