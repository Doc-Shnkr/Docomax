---
title: "EpikLab Feature Backlog"
sidebar_label: "Feature Backlog"
last_update:
  date: 2026-02-26
  author: KB import
---

# EpikLab Feature Backlog

*Source: FEATURE-BACKLOG.md (derived from ENG-EpikLab Product Features PDF, Feb 2026) · Last edited: 2026-02-26*

**Legend** — Priority: High / Medium / Low. Status: Todo · In Progress · Done.

## Product features

### 1. Enhanced Order Form — Tooth Selector (ExoCAD-style) — High

**Status:** Todo · **ETA:** 2 sprints · **Impact:** faster case creation, fewer remakes.

A clickable FDI-notation tooth chart (1–48) with hover/selection states.

- **Per-tooth fields:** Crown Type (PFM, Zirconia, Metal, etc.), Shade/Staining (optional dropdown), Notes per tooth.
- **UX:** quadrant-based grid (Upper Right → Upper Left → Lower Left → Lower Right); selected teeth highlighted; bulk actions "Select All Anteriors" and "Clear All".
- **Files:** `src/pages/orders.tsx`; new `src/components/orders/ToothSelector.tsx`; backend `models/order_items.js` (add `tooth_number`, `crown_type`, `shade`); `controllers/orderItemController.js`.

### 2. Implant Information Module — Medium

**Status:** Todo · **ETA:** 1 sprint · **Impact:** precision in implant prosthetic workflows.

Optional section under the crown/bridge form for implant case details.

- **Fields:** Implant System (Nobel Biocare, Straumann, Zimmer, etc.), Connection Type (Internal Hex, Conical, External Hex), Healing Cap Present (Yes/No), Scan Body Type, file upload (STL or intraoral scan screenshots).
- **Files:** `src/pages/orders.tsx`; new `src/components/orders/ImplantSection.tsx`; backend `order_items` columns `implant_system`, `connection_type`, `healing_cap`, `scan_body_type`.

### 3. Case Completion — "Fitting Done" Flag — High

**Status:** Todo · **ETA:** 1 sprint · **Impact:** reduces ambiguity, prompts timely feedback.

A "Fitting Done" toggle visible only to the dentist in the order status bar.

- **Logic:** if not marked within X days (configurable per lab, see #6), auto-flag as "Assumed Fitted"; flag true → archive case + add to rating queue → triggers rating flow (#7). Configurable timeout 7–30 days.
- **Files:** `src/pages/orders.tsx` / `order-detail-enhanced.tsx`; backend `models/order.js` (`fitting_done`, `fitting_done_at`, `assumed_fitted`); `controllers/orderController.js`; new auto-closure cron in `cron/`.

### 4. Technician Notes — Threaded Comments View — Medium

**Status:** Partially Implemented · **ETA:** 0.5 sprint · **Impact:** better intra-lab communication.

Upgrade the technician note area to a threaded comments view showing timestamp, department badge (Ceramic, QC), `@mentions` (e.g., `@reception`), edit-own-note only. Already partially implemented — improve the UI to show thread history by default.

- **Files:** `src/pages/workflow.tsx` or `order-detail-enhanced.tsx`; upgrade the existing comment component.

### 5. File Attachments — WhatsApp-style Upload — High

**Status:** Todo · **ETA:** 1.5 sprints · **Impact:** speeds up communication, especially for remote dentists.

Make uploads as easy as WhatsApp: drag-drop on desktop, camera button on mobile.

- **Requirements:** drag-and-drop (desktop); camera button (mobile, access → compress → upload); accepted types JPG, PNG, STL, OBJ, DCM (DICOM); auto-label by type ("Pre-Op Photo", "3D File", "DICOM Scan").
- **Files:** new `src/components/shared/FileAttachment.tsx`; backend Supabase Storage buckets (`orders`, `clients`) enabled in `src/lib/supabase-storage.ts`; `controllers/orderController.js` handles file metadata.

### 6. Auto-Closure Timer Customization (Lab Admin) — Medium

**Status:** Todo · **ETA:** 1 sprint · **Impact:** greater flexibility per lab workflow.

Let labs configure their own case timeout (currently fixed at 15 days), 7–30 days, used for auto-closing old orders, triggering rating reminders, and archiving.

- **Files:** `src/pages/settings.tsx`; backend `models/lab.js` (`case_closure_timeout_days`, integer, default 15); update the auto-closure cron to read per-lab setting.

### 7. Order Rating Workflow (Post-Closure) — Medium

**Status:** Todo · **ETA:** 1.5 sprints · **Impact:** feedback loop between dentist and lab.

After a case is "Fitting Done" or auto-closed, prompt both parties to rate.

- **Components:** star system (1–5), sentiment tag ("Excellent", "Average", "Delayed", "Damaged"), optional text comment; both dentist and lab rate each other.
- **Gamification:** "Top Rated Lab" badge; dentist sees average rating per lab before ordering.
- **Files:** new `src/components/orders/RatingModal.tsx`; backend `order_ratings` table (`order_id`, `rated_by`, `rated_type`, `stars`, `tag`, `comment`); new `POST /order/:id/rating`.

## Subscription limits

| Feature | Trial (7d) | Basic $29/mo | Standard $49/mo | Premium $99/mo |
|---|---|---|---|---|
| Max Users | 20 | 20 | 50 | 150 |
| Max Clients | 10 | 25 | 60 | 150 |
| Orders/month | 10 | 500 | 1,500 | 4,000 |
| Max Doctors | 10 | 200 | 500 | 1,500 |
| Max Products | 10 | 300 | 700 | 2,000 |
| Max Departments | 10 | 10 | 20 | 50 |
| Product Categories | 10 | 30 | 60 | 150 |
| Storage | 1 GB | 10 GB | 25 GB | 100 GB |
| Attendance | – | Basic | Detailed | Advanced |
| WhatsApp Notifications | – | Limited | Higher caps | Highest + priority |
| Advanced Analytics | – | Yes | Yes | Yes (with drill-down) |
| Bulk Imports & API | No | Annual only | Annual only | Annual only |
| Doctor Dashboard | No | Annual only | Annual only | Annual only |

## Sprint estimates summary

| Sprint | Features |
|---|---|
| Sprint 1 | #3 Fitting Done Flag + #6 Auto-closure Timer |
| Sprint 2 | #5 File Attachments + #4 Threaded Notes |
| Sprint 3–4 | #1 Tooth Selector (largest item) |
| Sprint 5 | #2 Implant Module + #7 Rating Workflow |
