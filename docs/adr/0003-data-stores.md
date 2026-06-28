---
title: "ADR-0003: Relational data stores — Aurora MySQL (EpikDoc PRO) and Cloud SQL MySQL (EpikLab)"
sidebar_label: "0003 — Data stores"
last_update:
  date: 2026-03-09
  author: KB import
---

# ADR-0003: Relational data stores — Aurora MySQL (EpikDoc PRO) and Cloud SQL MySQL (EpikLab)

| | |
|---|---|
| **Status** | <span className="status-badge status-approved">Accepted</span> |
| **Date** | 2026-03-09 |
| **Deciders** | Doc / EpikDoc engineering |
| **Supersedes** | — |
| **Superseded by** | — |
| **Source** | Backend-Infrastructure-Guide-V3, EpikLab-Tech-Spec-Schema, Backend-Architecture-KT |

## Context
Both EpikDoc products are transactional, multi-tenant SaaS systems with strongly relational domains (clinics/labs, users, appointments/orders, invoices, subscriptions). They need referential integrity, ORM support, soft-delete for compliance, and tenant isolation by a tenant-id foreign key. Each product chose a managed MySQL service on its respective cloud rather than a NoSQL store.

## Decision
Standardise on **managed relational MySQL**, with each product hosting on its own cloud:

**EpikDoc PRO (AWS):**
- **Amazon Aurora MySQL** (engine `8.0.mysql_aurora.3.11.1`), Serverless v2 with scaling MinCapacity=0.5 / MaxCapacity=64, in `ap-south-1`.
- **Primary write cluster plus a read replica** — write operations hit the primary, read queries are routed to the read replica for read scalability. `STRICT_TRANS_TABLES` SQL mode is enabled.
- Schema conventions (from the Backend KT): ~28 models, all tables prefixed `ed_`, **UUID primary keys** for distributed systems, **soft deletes** via `is_deleted` flags, audit logging on 25 models, JSON fields for schema flexibility, and DB-level unique constraints/indexes.
- Schema changes ship as Django migrations; the V3 cutover runs 19 migrations (including two data-heavy backfill/dedup migrations) against a snapshot-restored V3 cluster only — never against the live V2 DB.

**EpikLab (Google Cloud):**
- **MySQL 8 on Google Cloud SQL** (instance `epiklab-staging`, shared staging/prod per the spec), accessed from Cloud Run over a **Unix socket via the Cloud SQL Auth Proxy** sidecar.
- Sequelize ORM connection pool: max 10, min 2, acquire 60s, idle 10s.
- Schema conventions: 35 Sequelize models, **CHAR(36) UUID** primary keys, **paranoid soft-delete** (`deleted_at`) on all tables, `utf8mb4` collation, InnoDB engine; migrations are timestamp-prefixed Sequelize migrations (45 applied).
- Multi-tenancy by `lab_id` (and `clinic_id` for clinic models), scoped on every query by middleware.

## Consequences

**Positive**
- Relational integrity and mature ORM tooling (Django ORM / Sequelize) fit the highly relational domains.
- Aurora Serverless v2 auto-scales (0.5&ndash;64 ACU) for variable load; AWS read replica offloads read traffic.
- UUID PKs and soft-delete are consistent across both products, easing reasoning and compliance/audit needs.
- Snapshot-then-restore for the V3 DB gives a clean rollback boundary (V2 DB untouched during migration).

**Negative / trade-offs**
- EpikLab's Cloud SQL instance is documented as a **shared staging/prod** instance — a blast-radius and isolation risk.
- EpikDoc's "Lab and CRM use separate RDS clusters," raising AWS cost; consolidation into a single cluster is logged as (low-severity) tech debt.
- Two different clouds and ORMs across the two products means duplicated operational knowledge.
- Data-heavy migrations (e.g. 12k+ row backfill, dedup pass) are high-risk and require a maintenance window and developer supervision.

## Alternatives considered
> TODO(owner): no alternative data stores (e.g. PostgreSQL, NoSQL, single-cloud consolidation) are documented as having been evaluated — confirm.

## Changelog
- 2026-03-09 — Recorded from EpikLab-Tech-Spec-Schema (Cloud SQL MySQL, schema conventions) and Backend-Infrastructure-Guide-V3 / Backend-Architecture-KT (Aurora MySQL, read replica, UUID/soft-delete conventions).
