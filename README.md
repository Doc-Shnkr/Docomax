# Docomax — EpikDoc Knowledge Base

The internal knowledge base for **EpikDoc AI** — India's AI-first dental platform. PRDs,
architecture decision records (ADRs), product specs, and engineering runbooks, organized
feature-by-feature. This is our Confluence alternative: plain Markdown, version-controlled,
searchable, and readable by both humans and Claude Code.

Rendered with [Docusaurus](https://docusaurus.io/) and deployed on Vercel.

## Quick start

```bash
npm install
npm start        # local preview at http://localhost:3000
npm run build    # static build into ./build
```

## What's inside

| Section | Path | Contents |
|---|---|---|
| Overview | `docs/intro.md` | Start here — company, products, how the KB is organized |
| Products | `docs/products/` | One page per surface: EpikDoc Pro, Patient LLM, XRayIQ, EpikVoice, EpikLabs, EpikCRM |
| PRDs | `docs/prd/` | Product requirement docs, one per feature |
| ADRs | `docs/adr/` | Architecture decision records |
| Engineering | `docs/engineering/` | Architecture, technical specs, runbooks, backlog |

## Contributing

Read [`CLAUDE.md`](./CLAUDE.md) for conventions. In short: copy the relevant `_template.md`,
fill it in, keep the **Status** and **Last edited** fields current, and never invent facts —
mark gaps with `> TODO(owner): ...`.

> **Confidential — internal use only.** Contains product strategy and architecture.
