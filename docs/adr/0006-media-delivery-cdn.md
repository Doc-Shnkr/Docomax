---
title: "ADR-0006: Media & SPA delivery — object storage behind CloudFront with explicit /assets/* behavior"
sidebar_label: "0006 — Media & CDN"
last_update:
  date: 2026-02-28
  author: KB import
---

# ADR-0006: Media & SPA delivery — object storage behind CloudFront with explicit /assets/* behavior

| | |
|---|---|
| **Status** | <span className="status-badge status-approved">Accepted</span> |
| **Date** | 2026-02-28 |
| **Deciders** | Doc / EpikDoc engineering |
| **Supersedes** | — |
| **Superseded by** | — |
| **Source** | CLOUDFRONT_FIX, Backend-Architecture-KT |

## Context
EpikDoc stores user media (CRM files, import files, audit logs and dental **X-ray images**) in **AWS S3** — the Backend KT documents three buckets: `CRM_FILES`, `IMPORT_FILE`, and `AUDIT_LOG`. X-ray images are analysed by Roboflow computer-vision models. The frontend is a single-page application (SPA) served via **CloudFront** (e.g. `labs-staging.epikdoc.ai`).

A delivery bug surfaced: even after build configuration and S3 `Content-Type` headers were corrected, CloudFront's default SPA behavior routed **all** requests — including hashed JS bundles under `/assets/*.js` — to the SPA's `index.html`. The browser therefore received `text/html` with MIME-type errors instead of the JavaScript modules, because CloudFront routing happens **before** S3 is consulted, so build/S3 fixes alone could not resolve it.

## Decision
Deliver media and the SPA from **S3 object storage fronted by CloudFront**, and split CloudFront routing by path so static assets bypass the SPA fallback:

1. **Dedicated `/assets/*` behavior** routed directly to the S3 origin, with a **higher precedence (lower order number)** than the default `*` behavior, GET/HEAD/OPTIONS, viewer protocol redirect HTTP&rarr;HTTPS, and a long-lived cache policy (CachingOptimized or custom TTL 31,536,000s / 1 year).
2. **Default `*` behavior** continues to serve the SPA: error pages map 403&rarr;200&rarr;`/index.html` and 404&rarr;200&rarr;`/index.html` for client-side routing, with caching disabled for `index.html`.
3. **Cache invalidation** (`aws cloudfront create-invalidation --paths "/*"`) after deploying behavior changes.
4. **Verification:** `curl -I .../assets/<bundle>.js` must return `Content-Type: application/javascript`; `curl -I .../dashboard` must return `text/html`.

Media itself remains in S3 buckets (`CRM_FILES`, `IMPORT_FILE`, `AUDIT_LOG`), with X-ray images served from S3 and consumed by Roboflow.

## Consequences

**Positive**
- JS/CSS bundles serve with correct MIME types and a 1-year cache, fixing the load failure and improving cache hit ratio.
- SPA client-side routing still works for application paths via the 403/404 &rarr; `index.html` rewrite.
- Reuses existing AWS primitives (S3 + CloudFront) with no new service.

**Negative / trade-offs**
- CloudFront behavior precedence is configuration that must be maintained; a misordered behavior reintroduces the bug.
- Long-lived asset caching depends on content-hashed filenames; `index.html` must stay uncached or stale deploys occur.
- The KT flags that **X-ray image S3 paths have no expiry** (URLs valid indefinitely), recommending presigned-URL expiry (e.g. 1 hour) — a security gap on the media side not addressed by the CloudFront fix.
- WAF status on CloudFront is documented as unknown (potential security/cost gap).

## Alternatives considered
- **Build-time / S3 `Content-Type` fixes alone** — rejected: insufficient because CloudFront routing precedes S3, so HTML was still returned for `/assets/*`.
- **Lambda@Edge to inspect paths and set headers** — listed as a temporary workaround, "not recommended"; the proper fix is CloudFront behavior configuration.
- **Different CDN/service that handles this automatically** or **serving assets from a separate domain/subdomain** — listed as fallback options, not adopted.

## Changelog
- 2026-02-28 — Recorded from CLOUDFRONT_FIX (behavior split, SPA fallback, verification) and Backend-Architecture-KT (S3 buckets, X-ray media, URL-expiry tech debt).
