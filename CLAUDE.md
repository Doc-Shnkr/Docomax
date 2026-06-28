# EpikDoc Docs — agent & contributor guide

This repo is the **single source of truth for EpikDoc product docs**: PRDs, architecture
decisions (ADRs), per-product specs, and engineering runbooks. It renders to a Docusaurus
site (deployed on Vercel). Everything is plain Markdown so it stays greppable, diffable,
and readable by Claude Code.

## Structure
- `docs/intro.md` — landing page
- `docs/products/` — one file per product surface (EpikDoc Pro, Patient LLM, XRayIQ, EpikVoice, EpikLabs, EpikCRM)
- `docs/prd/` — product requirement docs. One file per feature: `prd-<feature>.md`. Copy `_template.md`.
- `docs/adr/` — architecture decision records. Numbered: `NNNN-<slug>.md`. Copy `_template.md`.
- `docs/engineering/` — cross-cutting architecture, technical specs & runbooks.

## Conventions
- Every doc starts with frontmatter (`title`, `sidebar_position` optional, `last_update` with `date`).
- PRDs and ADRs carry a **Status** and a changelog line per material edit.
- File names: lowercase, hyphenated. ADRs are zero-padded 4-digit (`0007-...`).
- Never edit a decided ADR's decision — supersede it with a new ADR.
- Where a fact isn't yet known, mark it explicitly: `> TODO(owner): ...`. Never invent specifics.

## Provenance
Most docs in this KB were imported from EpikDoc's working files (decks, Word/PDF specs,
Claude Code session docs). Each imported doc records its **Source** and **Last edited** date
near the top so the original artifact can be traced. `last_update.date` in frontmatter reflects
the source file's real modification date, not the import date.

## For Claude Code
- Before implementing a feature, **read the relevant PRD in `docs/prd/` and any ADR it references.**
  Treat the PRD's requirements and non-goals as the spec.
- After implementing, **update the PRD's Status and changelog**, and add an ADR if you made a
  non-obvious architectural choice.
- This repo is separate from the code repos. When working in a code repo, these docs are NOT
  auto-loaded — open this repo or paste the relevant doc path when you need it as context.

## Local
    npm install
    npm start        # preview at http://localhost:3000
    npm run build    # production build into ./build
