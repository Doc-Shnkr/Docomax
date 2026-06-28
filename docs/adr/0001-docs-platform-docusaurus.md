---
title: "ADR-0001: Docusaurus + Markdown for the knowledge base"
sidebar_label: "0001 — Docs platform"
last_update:
  date: 2026-06-27
  author: KB import
---

# ADR-0001: Docusaurus + Markdown for the knowledge base

| | |
|---|---|
| **Status** | <span className="status-badge status-approved">Accepted</span> |
| **Date** | 2026-06-27 |
| **Deciders** | Doc / EpikDoc |
| **Supersedes** | — |
| **Superseded by** | — |
| **Source** | KB setup decision |

## Context

EpikDoc's product knowledge — PRDs, architecture specs, runbooks — was scattered across Word
docs, PDFs, PowerPoint decks, and Claude Code session files in OneDrive. There was no single,
searchable, version-controlled source of truth, and no easy way for Claude Code to read the
current spec for a feature before implementing it. We wanted a "Confluence alternative" that:

- keeps content in **plain text** so it is diffable, greppable, and reviewable in pull requests;
- is **readable by Claude Code** without a proprietary API;
- renders to a **searchable site** for humans;
- is **cheap to host** and easy to deploy.

## Decision

Author all knowledge-base content as **Markdown/MDX** in the `Doc-Shnkr/Docomax` Git repository,
and render it with **Docusaurus 3** deployed on **Vercel**. Content lives under `docs/`, organized
into `products/`, `prd/`, `adr/`, and `engineering/`. The sidebar is auto-generated from the folder
structure. Conventions are documented in `CLAUDE.md`.

## Consequences

**Positive**

- Single source of truth in Git: history, blame, PR review, and branching come for free.
- Claude Code can read any spec directly from the repo as context.
- Full-text search, versioning, and a clean reading experience via Docusaurus.
- Markdown keeps authoring friction low and avoids vendor lock-in.

**Negative / trade-offs**

- MDX is stricter than plain Markdown — raw `<` and `{` must be escaped, which requires a lint step.
- No WYSIWYG editor; contributors edit Markdown (mitigated by templates and the `editUrl` link).
- Imported binary artifacts (decks, PDFs) must be converted to Markdown to live in the KB.

## Alternatives considered

- **Confluence / Notion** — hosted wikis. Rejected: not plain-text, weaker Git/PR workflow, not as
  cleanly machine-readable for Claude Code, recurring per-seat cost.
- **GitHub wiki / raw Markdown folder** — simplest option. Rejected: no unified search, navigation,
  or versioned site rendering for non-technical readers.

## Changelog
- 2026-06-27 — Accepted. Initial KB platform decision.
