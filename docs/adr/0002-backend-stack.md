---
title: "ADR-0002: EpikDoc PRO backend stack — monolithic Django REST API on AWS ECS Fargate"
sidebar_label: "0002 — Backend stack"
last_update:
  date: 2026-02-22
  author: KB import
---

# ADR-0002: EpikDoc PRO backend stack — monolithic Django REST API on AWS ECS Fargate

| | |
|---|---|
| **Status** | <span className="status-badge status-approved">Accepted</span> |
| **Date** | 2026-02-22 |
| **Deciders** | Doc / EpikDoc engineering |
| **Supersedes** | — |
| **Superseded by** | — |
| **Source** | Backend-Architecture-KT, Backend-Infrastructure-Guide-V3 |

## Context
EpikDoc PRO is a dental/medical clinic management SaaS platform that must serve clinic operations (appointments, clinical notes, invoicing, prescriptions, subscriptions, reporting and AI features) from a single backend. At the documented scale the team prioritised simplicity of operation over the flexibility of a distributed system.

The platform is multi-tenant: a clinic is the organisational boundary, users can belong to multiple clinics, and all queries are filtered by `clinic_id` for data isolation via a `UserClinicRelationship` model. Request context (user, clinic, role, timezone, appointment) is carried in custom `x-` headers and validated by middleware.

> Note: this ADR covers the **EpikDoc PRO** backend (Django/MySQL/AWS). The separate **EpikLab** dental-lab product uses a different stack (Node.js/Express on Google Cloud Run) documented in its own technical spec.

## Decision
Build the EpikDoc PRO backend as a **monolithic Django REST API — not microservices** — with the following stack:

- **Framework / runtime:** Django 6.0.1 + Django REST Framework 3.16.1 on Python 3.12.
- **Application layout:** a single REST API composed of 27 Django apps (auths, clinic, users, files, appointments, invoices, clinical_notes, payments, subscriptions, prediction, prescription, llm.* and others), backed by two repositories — `epikdoc-backend-api` (main app) and `epikdoc-backend-common` (shared models/utilities).
- **Request flow:** Client (with headers) &rarr; Middleware &rarr; JWT Auth &rarr; URL Router &rarr; View &rarr; Serializer &rarr; DB &rarr; Response.
- **Runtime server:** Gunicorn with Uvicorn workers on port 8000, worker count computed at runtime as `2 * CPU_CORES + 1`, base image `python:3.12-slim`.
- **Deployment:** Docker images built by an AWS CodeBuild pipeline (fetch secrets &rarr; build &rarr; push to ECR) and run on **AWS ECS Fargate** in region `ap-south-1`, fronted by an ALB. The V3 rollout adopts a **Blue/Green deployment** strategy: V3 runs in parallel with V2 behind separate ECS services / target groups, with traffic flipped at the ALB only after smoke tests and instant rollback retained for 24h.
- **Multi-tenancy:** enforced in application code via `UserClinicRelationship` and `clinic_id` filtering rather than separate databases per tenant.

## Consequences

**Positive**
- Single deployable unit keeps operations, local setup and reasoning simple at current scale (the KT explicitly cites "monolithic Django (not microservices) for simplicity at current scale").
- One codebase and one ORM make cross-domain queries and transactions straightforward.
- Blue/Green on ECS gives zero-downtime releases and a ~30-second rollback path while keeping V2 live.

**Negative / trade-offs**
- A monolith couples all 27 apps into one release; no independent scaling or deployment per domain.
- The API Gateway proxy pattern in front of the service prevents per-endpoint authorization and per-endpoint rate limits (logged as tech debt, severity medium).
- All authenticated users are currently treated equally — RBAC/permission mapping is not yet implemented (recommended future work).
- Old ECR images are not cleaned up, increasing storage cost (tech debt).

## Alternatives considered
- **Microservices** — explicitly rejected in favour of a monolith "for simplicity at current scale." No further alternatives (e.g. alternative frameworks or runtimes) are documented.

> TODO(owner): rationale for choosing Django/DRF specifically over other Python frameworks is not documented in source — confirm.

## Changelog
- 2026-02-22 — Recorded from Backend-Architecture-KT (backend stack, apps, deployment) and Backend-Infrastructure-Guide-V3 (Blue/Green ECS Fargate deployment).
