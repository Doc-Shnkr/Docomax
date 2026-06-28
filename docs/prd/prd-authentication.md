---
title: "Auth & Onboarding PRD"
sidebar_label: "Authentication"
last_update:
  date: 2026-05-03
  author: KB import
---

# Auth & Onboarding (PRD v2.1)

| | |
|---|---|
| **Status** | <span className="status-badge status-review">In Review</span> |
| **Product** | EpikDoc PRO |
| **Owner** | EpikDoc Product |
| **Last edited** | 2026-05-03 |
| **Source** | EpikDoc-Auth-PRD-v2.pptx |

A complete redesign of authentication and onboarding: Google OAuth, zero-friction signup, and progressive verification. This revision incorporates a corrected backend change estimate (5 files / ~25 LOC) and two previously omitted files.

## Problem

1. **Frontend soft-block** — `PostLoginVerifyModal` is commented out (`AppLayout.tsx:120`). Doctors land on a broken dashboard with only a toast.
2. **Backend hard-block** — `require_headers.py:46` returns HTTP 412 on ~95% of endpoints when the clinic is unverified, silently. The toast says "reminder" while the API says "frozen".
3. **Signup friction** — 4 mandatory fields plus email verification before any access. Indian doctors abandon at this step.
4. **No Google OAuth** — a single identity method, with zero social login.
5. **Onboarding wall** — an 8-step wizard forced post-login, even though proofs only gate the public directory, not the dashboard.

## Goals & non-goals

**Goals**

- One-click Google OAuth login that sets email verified (Phase 2 build).
- Move the access gate from `clinic.is_email_verified` to user-level `mobile OR email verified`.
- Make phone OTP the default login; password becomes a secondary tab. Signup drops to 2 fields.
- Clinic setup powered by Google Places autocomplete, with manual fallback.
- A progressive-trust model: 1-of-2 verifications unlocks the dashboard; 2-of-2 unlocks adding patients; proofs gate the directory only.

**Non-goals (deferred)**

- EpikDoc Directory / public profiles and patient discovery — Phase 3.
- Sub-accounts for invited team members (names + phones only; WhatsApp queue).

## Users & use cases

- **Doctors signing up** — want minimal friction; OTP-first matches the WhatsApp/Paytm pattern familiar to Indian doctors.
- **Tech-savvy doctors** — prefer Google one-click; the Google button sits above the tab toggle.
- **Returning users** — log in via OTP, magic link, password, or (Phase 2) Google.

## Requirements

### Functional

**Auth state machine & access tiers**

- **Entry / authenticate**: Phone OTP, magic link, password, or Google OAuth (Phase 2).
- **Gate 1 — Dashboard**: `user.is_mobile_verified OR user.is_email_verified` (1 of 2). Unlocks scheduling, billing/invoicing, AI + reports, lab orders, calendar.
- **Gate 2 — Add Patients**: `user.is_mobile_verified AND user.is_email_verified` (2 of 2). Unlocks patient records, medical history, treatment plans, prescriptions. Required for DPDP compliance — patient data requires dual-factor verified identity.
- **Gate 3 — EpikDoc Directory** (Phase 3, non-blocking): clinic email verified + onboarding complete + proofs uploaded + admin review. Enables public profile, AI-verified badge, and patient discovery.

**Login screen**

- Google OAuth button visible, routes to phone collection.
- OTP tab selected by default on load; "Send OTP" disabled until 10 digits entered.
- Password tab: show-toggle, remember-me, forgot-password all functional. Email appears only in the password tab.
- Switching tabs resets validation state. OTP sessions use `sessionStorage` (existing `authFlowService.ts`).

**OTP verification screen** — two contexts:

- **Context A (Login)**: CTA "Verify & Sign In", on success goes to Dashboard, no email nudge, sets `user.is_mobile_verified`.
- **Context B (Post-signup)**: CTA "Verify & Continue", on success goes to Quick Setup, shows email magic-link nudge, sets `user.is_mobile_verified`; email link auto-logs in (existing `VerifyEmail.tsx`).
- OTP boxes auto-advance on digit, backspace navigates back, paste supported. Uses existing `POST /auths/verify-mobile-otp` and `POST /auths/resend-otp` (resend throttled to 30s).

**Google OAuth flow (Phase 2)**

1. Google OAuth redirect with `openid + email + profile` scope.
2. New callback `POST /auths/google` — verify `id_token`, extract email, name, `google_id`.
3. Set `user.is_email_verified = true` always; if `clinic.email` matches, set `clinic.is_email_verified = true`.
4. Collision check on phone (see below).
5. Collect phone via new screen if not on record (no password hash created).
6. Issue session, redirect to Quick Setup (new) or Dashboard (returning).

**Account collision handling** — after phone entry following Google OAuth:

- **Type A — Linkable**: phone exists, no email attached. OTP proof required (3-step: Confirm → OTP → Done). Sets email verified on the existing account; Google added as a second login method; patient records unlocked post-merge.
- **Type B — Separate**: phone exists AND has email (another doctor's account). No merge — hard block. Show masked existing email with "Log in to that account" or "Use different phone number". Each phone = one identity.

**Signup & quick clinic setup**

- Signup: 2 fields only (full name, mobile). Email behind an opt-in "Also set up password login" checkbox; revealing email + password when ON. Same `/auths/register` endpoint.
- Quick Setup: clinic name via Google Maps autocomplete (Path A: Places dropdown → green confirmation, address hidden) or manual fallback (Path B: amber form, required address/city/pincode, backend geocodes lat/lng async). Optional team invites (names + phones).

**Dashboard**

- Persistent, non-dismissible verification status indicator when Gate 1 is reached but Gate 2 is pending.
- Sample-data toggle in the nav with a purple preview banner and inline CTAs.

### Non-functional

- Secure, encrypted, DPDP-compliant flows.
- Phase 1 backend is intentionally small (~25 LOC across 4 files) and ships before frontend work.
- Rate limiting on `POST /auths/google` to prevent token stuffing is an open security question.

## User stories / flows

- As a doctor, I sign up with name + phone, verify via OTP, complete Quick Setup with Maps autocomplete, and reach the dashboard — without verifying email first.
- As a doctor, I verify email later via the persistent dashboard nudge to unlock adding patients.
- As a returning doctor with Google, I authenticate one-click; if my phone is already on file with no email, I link accounts via OTP proof.

### Backend changes (Phase 1, ~25 LOC, 4 files, ships first)

| File | Change | Risk |
|---|---|---|
| `middleware/require_headers.py:46–47` | Replace `clinic.is_email_verified` gate with `user.is_mobile_verified OR user.is_email_verified` | HIGH (load-bearing) |
| `middleware/llm_require_headers.py:35–37` | Same gate on AI endpoints (twin of change 1) | HIGH |
| `epikdoc_backend_api/custom_fields.py:107–108` (ClinicField) | Update ClinicField validator to check user-level verification, or remove it — audit usage first | MED |
| `patient/views.py` (or middleware) | Require `user.is_mobile_verified AND user.is_email_verified` on `POST /patients/create` (~15 LOC) | MED |

All other `/auths/*` endpoints (`/login`, `/register`, `/verify-mobile-otp`, `/login-with-otp`, `/forgot-password`, `/verify-email`) are unchanged.

### API reference (selected)

| Method | Endpoint | Purpose | Status |
|---|---|---|---|
| POST | `/auths/google` | Receive Google token, verify, find/create user, return JWT | NEW (~200 LOC) |
| POST | `/auths/link-google` | Link Google to existing phone account after OTP proof | NEW (~150 LOC) |
| POST | `/auths/login` | Email/password login | Unchanged |
| POST | `/auths/login-with-otp` | Request OTP for phone login | Unchanged |
| POST | `/auths/verify-mobile-otp` | Verify OTP (login + post-signup) | Unchanged |
| POST | `/auths/register` | Signup, auto-injects `type_of_registration` | Unchanged |
| POST | `/clinic/create` | Create clinic — now accepts Maps lat/lng | Updated |
| POST | `/patients/create` | Create patient — new dual-verify gate | Updated |

## Success metrics

> TODO(owner): No quantitative success metrics (e.g., signup completion rate targets) were defined in the source. The stated qualitative goal is reduced signup abandonment among Indian doctors.

## Open questions & risks

| Severity | Question | Owner |
|---|---|---|
| MED | Calendar `/calender/` whitelist — intentional or legacy oversight? Misspelling is wired into routes. | BE Lead |
| HIGH | Token expiry mismatch: `set_email_token()` defaults 24h but `verify_email()` enforces a shorter window. Which is authoritative? | BE Lead |
| MED | Does Google OAuth satisfy "email verified" for the magic-link resend nudge display? | Product |
| HIGH | ClinicField scope — how many endpoints use it? Audit needed before the change lands. | BE Lead |
| MED | If a doctor links Google post-setup and emails match, should the clinic auto-verify? | Product + BE |
| LOW | WhatsApp provider for team invites — Interakt or WATI? | Infra |
| HIGH | Rate limit on `POST /auths/google` to prevent token stuffing? | Security |
| MED | `clinic.email unique=True` violations — does IntegrityError return a clean API message? | BE Lead |
| LOW | Should Google OAuth users be able to set a password later via Settings? | Product |

**Risk note:** the `require_headers.py:46` gate change is load-bearing and unblocks everything; it must ship before any frontend work.

## Implementation phases

- **Phase 1 (~2 weeks)** — Backend gate change + frontend redesign (~1,400 LOC FE across 2 new feature folders).
- **Phase 2 (~3 weeks)** — Google OAuth (BE ~400 LOC greenfield: `google_id` field + migration, `POST /auths/google`, `POST /auths/link-google`; FE ~800 LOC: phone collection, 3-step merge, Type B screen, Settings login methods).
- **Phase 3 (~6 weeks)** — EpikDoc Directory (proof upload, admin review queue, AI-verified badge, EpikLLM integration).

## Changelog

- 2026-05-03 — Imported from EpikDoc-Auth-PRD-v2.pptx.
