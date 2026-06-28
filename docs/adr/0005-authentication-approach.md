---
title: "ADR-0005: EpikDoc PRO authentication — phone-OTP-first with progressive verification and Google OAuth"
sidebar_label: "0005 — Authentication"
last_update:
  date: 2026-05-03
  author: KB import
---

# ADR-0005: EpikDoc PRO authentication — phone-OTP-first with progressive verification and Google OAuth

| | |
|---|---|
| **Status** | <span className="status-badge status-review">Proposed</span> |
| **Date** | 2026-05-03 |
| **Deciders** | Doc / EpikDoc engineering |
| **Supersedes** | — |
| **Superseded by** | — |
| **Source** | Auth-PRD-v2, Backend-Architecture-KT |

## Context
The existing EpikDoc auth flow created friction and broken states for the target users (Indian doctors):
- A frontend "soft-block" left doctors on a broken dashboard with only a toast (PostLoginVerifyModal disabled).
- A backend "hard-block": middleware returned HTTP 412 on ~95% of endpoints when a clinic was unverified — silently, while the UI only showed a reminder.
- Signup required 4 mandatory fields and email verification before any access, causing abandonment.
- There was no Google OAuth (single identity method), and an 8-step onboarding wall was forced post-login even though proofs only gate the public directory.

The base platform already uses **JWT (SimpleJWT)** with rotation and a blacklist, plus a custom `MobileNumberBackend` for SMS-based 6-digit OTP (10-minute expiry; actions: registration, forgot_password, login). The Auth PRD v2.1 is marked "In Review", so this ADR is recorded as **Proposed**.

## Decision
Adopt a **phone-OTP-first, progressive-trust** authentication model with **user-level verification gating**:

1. **Multiple entry methods, OTP default** — login offers Phone OTP (default tab), Password (secondary tab), Magic link, and **Google OAuth (Phase 2)**. The Google button sits above the tab toggle to minimise friction.
2. **Move the gate from clinic to user** — the load-bearing backend change replaces the `clinic.is_email_verified` gate in `middleware/require_headers.py` (line 46) with `user.is_mobile_verified OR user.is_email_verified`. This ships before any frontend work.
3. **Progressive trust / access tiers:**
   - **Dashboard** — 1 of 2: `user.is_mobile_verified` OR `user.is_email_verified`.
   - **Add patients / patient records** — 2 of 2: `user.is_mobile_verified` AND `user.is_email_verified`.
   - **EpikDoc Directory (public profile)** — optional, gated on clinic verification + onboarding + proofs + admin review (deferred to Phase 3).
4. **Zero-friction signup** — drop signup to 2 fields (name + mobile); email moves behind an optional "Also set up password login" opt-in; OTP-only doctors skip email entirely.
5. **Google OAuth (Phase 2, greenfield)** — new `POST /auths/google` callback verifies the Google `id_token`, sets `user.is_email_verified = true` (and `clinic.is_email_verified` if emails match), stores `google_id`, creates no password hash, and collects a phone number if absent. Each phone = one identity, with explicit account-collision handling (Type A linkable via OTP proof; Type B hard-block when the phone already has an email).
6. **Reuse existing endpoints** where possible — `POST /auths/verify-mobile-otp`, `POST /auths/resend-otp` (throttled), and the existing magic-link `VerifyEmail.tsx` auto-login flow are unchanged.

## Consequences

**Positive**
- Matches the WhatsApp/Paytm pattern Indian doctors expect; lower signup friction (2 fields) should reduce abandonment.
- User-level gating removes the silent 412 hard-block and the broken-dashboard soft-block.
- Progressive trust unlocks the dashboard immediately while still protecting patient records behind full (2-of-2) verification.
- Google OAuth adds a one-click method and auto-verifies email; small, scoped backend change (PRD cites ~5 files / ~25 LOC).

**Negative / trade-offs**
- Multiple entry methods (OTP, password, magic link, OAuth) plus collision handling increase auth surface and QA matrix.
- Phone is still required for patient records, so Google-only users hit a phone-collection step.
- "Each phone = one identity" hard-blocks Type B collisions, which can frustrate shared-number situations.
- Phasing (OAuth = Phase 2, Directory = Phase 3) means the full model lands incrementally.

## Alternatives considered
- **Keep email-verified-before-access + clinic-level gate** — rejected: caused abandonment and silent endpoint freezes.
- **No social login** — rejected: "single identity method in 2025" was a stated gap.

> TODO(owner): choice of Google as the sole OAuth provider (vs. other IdPs) and the deferral of Directory verification to Phase 3 are PRD-stage; confirm against shipped implementation.

## Changelog
- 2026-05-03 — Recorded from Auth-PRD-v2 (state machine, access tiers, OAuth flow, signup) and Backend-Architecture-KT (JWT SimpleJWT, MobileNumberBackend OTP).
