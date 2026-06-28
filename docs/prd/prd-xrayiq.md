---
title: "PRD: XRayIQ"
sidebar_label: "XRayIQ"
last_update:
  date: 2025-04-16
  author: KB import
---

# PRD: XRayIQ

| | |
|---|---|
| **Status** | <span className="status-badge status-draft">Draft</span> |
| **Product** | XRayIQ |
| **Owner** | Doc / EpikDoc |
| **Last edited** | 2025-04-16 |
| **Source** | Epikscan pitch.docx; EpikScan1212.pptx; Epikscan Patent By Dr.Shanker.docx |

> XRayIQ is the productized version of the earlier "EpikScan" AI oral self-screening work. The pitch and deck below describe EpikScan; this PRD is grounded in that material.
>
> TODO(owner): confirm the current XRayIQ name, scope, and packaging versus the EpikScan source.

## 1. Problem

Oral healthcare in India lags other consumer industries on convenience, trust, and scalability. People who want better oral health avoid the dentist out of fear and inconvenience; in dental colleges, patients spend hours in waiting rooms for initial consultations while faculty and students spend time on basic screenings rather than treatment. The pitch frames the gap with these figures: only 6% of consultations in India happen online; ₹200 per capita is spent on health monitoring devices; and 79% of rural India lacks access to specialist care. The result is delayed diagnosis, late-stage cases, patient non-compliance, and overcrowded clinics.

## 2. Goals & non-goals

**Goals**

- Let patients screen their oral health at home or at public kiosks, reducing fear and unnecessary visits.
- Reduce patient waiting times in dental colleges (pitch target: up to 50%) via AI pre-screening and direct department assignment.
- Give dentists pre-screened, informed patients to improve diagnostic efficiency.
- Promote preventive care and patient awareness with early detection and visual education.
- Provide a low-cost, scalable solution deployable across rural and urban India.
- For colleges, double as a hands-on AI-training and learning tool for students.

**Non-goals**

- Replace the dentist's clinical judgment; the AI provides screening and triage, with treatment delivered by the relevant department/clinician.

> TODO(owner): confirm additional non-goals (e.g., definitive diagnosis, conditions out of scope).

## 3. Users & use cases

- **Patients / general public** — self-scan at home or kiosk using the guided mobile app, receive an AI-powered diagnosis and visual report, understand treatment options, and consult a dentist only when necessary.
- **Dental colleges** — install kiosks or deploy the app to pre-screen patients before/on arrival, route them to the correct department, reduce waiting-room congestion, and run student AI-training modules with faculty grading.
- **Clinics & dentists** — receive patients with AI-generated diagnostic reports for faster, better care.

Pitch-stated workflow (colleges): patient registers via kiosk or app → performs guided self-scan → AI detects issues and assigns to the correct department → patient visits the assigned department → dashboards track patient flow and departmental workload.

## 4. Requirements

### Functional

- **Self-screening capture** — guided intraoral image capture via the mobile app or a smartphone-compatible attachment.
- **AI diagnostics** — detect primary oral health issues (e.g., cavities, gum disease, early oral cancer signs), categorize complexity, and recommend treatment.
- **Visual reports** — AI-powered diagnosis with overlays and visual aids to educate patients.
- **Triage / department assignment** — assign patients to the correct department based on AI analysis.
- **Dashboards** — track patient flow and departmental workload.
- **Student AI-training loop** — students mark lesions; faculty grade AI-labeled lesions for accuracy; student-labeled images train and improve the model, with instant feedback to students.
- **Deployment modes** — at-home self-scan, public kiosks, and college camps.

### Non-functional

- **Low-cost hardware** — smartphone-compatible attachment cited at ~₹500 per unit, leveraging existing student/patient smartphones; no expensive additional equipment.
- **Scalability** — deployable across rural and urban settings.
- **Accuracy / trust** — AI positioned to provide accurate, unbiased insights; model accuracy improves over time via faculty-verified student contributions.

> TODO(owner): define non-functional targets (diagnostic accuracy/sensitivity, image-quality requirements, privacy/data handling for intraoral images, supported devices).

## 5. User stories / flows

- As a **patient**, I want to self-scan my oral health at home and get a clear visual report so that I know whether and when to see a dentist.
- As a **college**, I want patients pre-screened and auto-assigned to the right department so that waiting times and bottlenecks drop.
- As a **student**, I want to mark lesions on real scans and get faculty feedback so that I build AI-assisted diagnostic skills.
- As a **dentist**, I want patients to arrive with a pre-diagnosed report so that I spend time on treatment, not initial screening.

## 6. Hardware & IP

EpikScan's hardware is a smartphone-based intraoral imaging device. A patent revision request (Dr. Shanker, Apr 2025) describes the intended design and IP strategy, aimed at differentiating from prior art such as Dental Monitoring's ScanBox and Align's image-capture systems. Key requested design elements:

- A light-collimating, focus-maintaining cylindrical attachment with optional modular inserts and snap-fit sterilizable components (avoiding generic tube/U-shape reflectors).
- A hinged smartphone cradle with an adjustable strap system (no screw-based clamps), plus a camera alignment notch.
- A non-linear "S"-curve ergonomic handle with a ratchet-based angular adjuster.
- An integrated guidance system: optional LED cue ring and a Bluetooth remote capture button.
- A trapezoidal mouthpiece and a base disinfectant compartment.
- Claims expansion around sterilization method, LED illumination ring, ergonomic adjustability, optical augmentation, and a software integration layer.

The patent assessment flags the smartphone-based imaging concept and the cylindrical attachment (light isolation/positioning) as strong claim areas, while generic ergonomic/clamp/portability features are weak standalone and should be paired with structural innovations.

> The source explicitly requests that the patent draft be handled formally over email rather than WhatsApp, with a complete claim set, referenced prior art, and a structured specification and abstract.
>
> See source: Epikscan Patent By Dr.Shanker.docx.

## 7. Cost model (pitch, college scenario)

The deck presents a Year-1 cost comparison for colleges building alone vs. adopting EpikScan: ₹1,18,00,000 alone vs. ₹47,00,000 with EpikScan — a stated saving of ₹73,00,000 (~63% reduction), including free training/deployment for the pilot program. The model also cites SaaS pricing tailored for educational institutions.

> TODO(owner): confirm whether this pitch-era cost model carries over to XRayIQ commercial pricing.

## 8. Success metrics

- Waiting-time reduction in colleges — pitch target up to 50% (before: 15–45 min / 2–3 hours cited variously; after: pre-screened in under 5 minutes).
- 40% of patient time stated to be spent waiting for initial screenings (baseline to reduce).

> TODO(owner): add validated baselines and targets for diagnostic accuracy, adoption, and patient throughput; pitch figures are aspirational, not measured.

## 9. Open questions & risks

- Clinical accuracy/liability of AI self-screening and the boundary between screening and diagnosis.
- Privacy and storage of intraoral images.
- Patent defensibility vs. existing IP (ScanBox, Align, and cited patents) — see IP section.
- Whether the pitch waiting-time and cost figures hold in real deployments.

## Changelog

- 2025-04-16 — Imported from Epikscan pitch.docx, EpikScan1212.pptx, and Epikscan Patent By Dr.Shanker.docx.
