---
title: Overview
sidebar_position: 1
slug: /
last_update:
  date: 2026-06-27
  author: KB import
---

# EpikDoc Knowledge Base

Welcome to the EpikDoc internal knowledge base — the single source of truth for product
requirements, architecture decisions, and engineering documentation. This is our Confluence
alternative: plain Markdown, version-controlled in [`Doc-Shnkr/Docomax`](https://github.com/Doc-Shnkr/Docomax),
searchable, and readable by both the team and Claude Code.

## What EpikDoc is

EpikDoc is an AI-first dental platform built in India — "a dental super app, built by dentists
for dentists." It connects **patients, dentists, and labs** in one ecosystem around AI-assisted
diagnosis, voice-powered documentation, lab workflows, and patient engagement. The mission is to
rebuild **trust** in oral healthcare through transparency and preventive, AI-driven care.

- **Founder & CEO:** Dr. Sanjeet Shanker
- **Base:** Ghaziabad, India
- **Compliance posture:** DPDP-aligned (India's Digital Personal Data Protection Act)
- **Traction (at Pro launch, Nov 2025):** 13,000+ AI second opinions facilitated; 1.8M+ AI X-ray reads
- **Addressable market cited:** ~$44B dental care ecosystem

> Figures above are from public launch materials. For current internal numbers, see the metrics
> sources in the financial model files and update here. `TODO(Doc): refresh traction metrics.`

## The product surfaces

| Surface | What it is | Audience |
|---|---|---|
| [EpikDoc Pro](/products/epikdoc-pro) | AI-first dental clinic management platform (the umbrella product) | Clinics |
| [Patient LLM](/products/patient-llm) | Consumer "AI dental doctor" — second opinions, X-ray clarity, find a dentist | Patients |
| [XRayIQ](/products/xrayiq) | AI dental X-ray analysis with patient-friendly visual reports | Dentists & patients |
| [EpikVoice](/products/epikvoice) | Voice-to-structured-clinical-notes (SOAP, prescriptions) | Dentists |
| [EpikLabs](/products/epiklabs) | Dental lab workflow & traceability | Labs & clinics |
| [EpikCRM](/products/epikcrm) | Patient management, billing, recall, WhatsApp engagement | Clinics |

## How this KB is organized

- **[Products](/products/epikdoc-pro)** — what each surface is and the features inside it.
- **[PRDs](/prd/)** — product requirements, one document per feature. Each carries a Status and changelog.
- **[ADRs](/adr/)** — architecture decision records. Numbered and immutable once decided.
- **[Engineering](/engineering/architecture-overview)** — architecture, technical specs, runbooks, backlog.

## Provenance & dates

Most pages here were **imported from EpikDoc's working files** — pitch decks, Word/PDF specs, and
Claude Code session documents. Each imported page records its original **Source** and **Last edited**
date so you can trace it back. Dates reflect the real modification date of the source artifact, not
the import date. Where the source left something unspecified, you'll see an explicit
`TODO(owner): …` rather than an invented fact.

See [`CLAUDE.md`](https://github.com/Doc-Shnkr/Docomax/blob/main/CLAUDE.md) for contribution conventions.
