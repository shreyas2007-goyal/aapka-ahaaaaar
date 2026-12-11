# Aapka Aahar — Detailed UI Audit & Design Research

**Date:** 2026-09-12 · **Auditor:** UI/UX redesign pass · **App:** `http://localhost:3000`
**Sources of evidence:** live running application (browser inspection), full source read of
`frontend/` (16,150 lines across 25 components + shell), live API responses, and 13 baseline
screenshots in `design-audit/before/`.

Companion documents: `UI_ENGINEERING.md` (decision summary) and
`UI_IMPLEMENTATION_PLAN.md` (execution order).

---

## 1. Methodology

1. Opened the running app (Next.js 14 frontend on :3000, FastAPI backend on :8000, SQLite db).
2. Navigated every ADMIN tab via the sidebar; captured desktop (1440×900) and mobile (390×844)
   screenshots **before any change** (`design-audit/before/desktop-*.png`, `mobile-*.png`).
3. Read the source of the shell (`app/page.tsx`, `app/layout.tsx`, `app/globals.css`,
   `tailwind.config.ts`), navigation (`Sidebar.tsx`, `Navbar.tsx`, `Logo.tsx`), and representative
   screens (`BatchList`, `MatchingView`, `DispatchTracker`, `ReceiverPortal`, `AnalyticsDashboard`,
   `WhatsAppRescueBar`, `ChatbotWidget`, `BackgroundVideo`, `LoginPage`).
4. Ran quantitative greps over all 25 components to size each recurring problem.
5. Checked the live `/api/surplus` response to verify suspected data defects.
6. Browsed public design-system documentation for verifiable reference patterns (section 7).

Limitations stated up front: **Linear's website returned 5xx errors during this session**, so no
pattern in this document is attributed to Linear. The previous W3CRM reference template was not
available on this device and was not used. All "before" evidence below is from the real running
app, not mockups.

---

## 2. Application inventory

### 2.1 Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14.2 (app router), React 18, TypeScript, Tailwind CSS 3.4 (CSS-variable tokens), lucide-react, Leaflet, qrcode.react |
| Routing | **Single client page** (`app/page.tsx`, 683 lines): 22 "tabs" switched in React state — no URLs, no deep links, browser Back does nothing |
| Backend | FastAPI (`backend/`), SQLAlchemy, SQLite (`aapka_aahar.db`); Next.js API routes proxy under `/api` |
| i18n | `lib/i18n.ts` — 925 translation keys, English + Hindi, per-component `getTranslation()` calls |
| Auth | Client-side only: role stored in `localStorage("apna_aahar_user")`; roles ADMIN / DONOR / RECEIVER / VOLUNTEER with per-tab allow-lists |
| Data refresh | `page.tsx` polls `fetchTopMetrics` + `fetchBatches` every 10 s |

### 2.2 Screens (tabs) and reachability

22 tabs for ADMIN: overview (Operations Map & Fleet), batches, prediction, planner, events,
vision, iot, fpu, matching, clusters, cvrp, dispatch, circular, restaurants, esg, passport,
receivers, analytics, integrations, report, chatbot, plus 4 grouped "hub" aliases
(`rescue_hub`, `iot_qc`, `circular_hub`, `compliance_hub`) that duplicate the same views behind
sub-tabs — reachable only from chatbot actions, not from the sidebar (dead UI weight).

Role gaps found: the **ADMIN sidebar omits "report"** (Report Surplus) even though
`ROLE_ALLOWED_TABS.ADMIN` includes it; the sidebar's DONOR/RECEIVER/VOLUNTEER sections are
hand-maintained separately from the allow-list, so the two can drift.

### 2.3 Component census (lines, with audit hot-spots)

| Component | Lines | Notes from read-through |
|---|---|---|
| FoodPassportModal | 1240 | Largest file; renders as a full tab (name says "Modal"); 9 mono/prose usages; 17 uppercase blocks |
| DispatchTracker | 1081 | Mission stepper, courier cards; 13 mono usages; white-on-black banner card inconsistent with theme |
| OperationsMap | 1043 | Leaflet map + region tabs + filter pills + right-hand mission card + metric tiles |
| ClusterCascadeView | 966 | 25 mono usages, 12 uppercase blocks, 3 gradients — densest offender |
| RestaurantPortal | 756 | 25 mono usages, 14 uppercase blocks |
| SurplusPredictor | 740 | 31 mono usages, 17 uppercase blocks, 8 gradients — worst typography offender |
| LoginPage | 633 | 16 mono usages, 13 uppercase blocks, 1 gradient |
| ChatbotWidget | 628 | Floating FAB + docked panel; 2 fixed-position trigger variants |
| page.tsx (shell) | 683 | Header + all tab rendering + 4 duplicate "hub" blocks |
| Others | 194–566 | BatchList, ReportSurplus, MatchingView, IoTMonitor, ReceiverPortal, etc. |
| Navbar.tsx | 251 | **Dead code — imported nowhere** (grep-verified) |

---

## 3. Quantified findings (grep evidence across all components)

| # | Metric | Count | Meaning |
|---|---|---|---|
| F1 | Hardcoded dark hex `#0a0a0a` / `#141414` / `#161618` | **258** | Surfaces bypass the token system entirely → light mode is unreliable; one palette change can't propagate |
| F2 | `font-mono` applied (per component occurrences) | **310** across 24/25 components | Monospace used for prose, buttons, city names — violates the project's own `DESIGN.md` |
| F3 | 10–11 px text instances (`text-[10px]`, `text-[11px]`) | **404** | Body copy pushed below comfortable reading size; density achieved by shrinking instead of structuring |
| F4 | `uppercase` class occurrences | 216 across 25 components | Shouty all-caps headers and labels everywhere |
| F5 | Ambient animation (`animate-pulse`, `animate-ping`, `animate-bounce`, custom radar/audio) | 24 + 6 + 4 + 2 keyframe sets | Movement on static information; nothing honors `prefers-reduced-motion` |
| F6 | Gradient usage | 26 across 8 components | Decorative `from-blue-600 via-indigo-600 to-blue-500` FABs, hero banners |
| F7 | `fixed`-position widgets | 14 across 7 components | Chat FAB + WhatsApp FAB + toast-style bars stack bottom-right and cover table row actions |
| F8 | Hardcoded z-index values ≥ 30 | frequent (`z-30/40/50`) | Unmanaged stacking; dialogs and widgets can collide |

---

## 4. Per-screen audit (desktop 1440×900, ADMIN role)

Each screen was opened and screenshotted. Ratings: 🔴 blocking usability, 🟠 significant, 🟡 minor.

### 4.1 Shell — header, sidebar, floating layer

| ID | Severity | Finding | Root cause (file:line) |
|---|---|---|---|
| S1 | 🟠 | Header shows **persona pill + separate "Switch Role" button that do the same thing**; on 390px the persona title wraps to 4 lines and dominates the bar | `app/page.tsx:283-333` |
| S2 | 🟠 | Sidebar: 22 text-only items (no icons), amber-glow active state (`bg-amber-500/15`, `shadow-amber-500/10`) clashing with blue CTAs and green/red status text; duplicated language button (sidebar + header) | `Sidebar.tsx:236-247, 196-205` |
| S3 | 🟠 | Two FABs (WhatsApp at `bottom-74px right-16px`, AaharBot at `bottom-16px right-16px`) overlay the bottom-right of every table; row action buttons sit underneath | `WhatsAppRescueBar.tsx:109`, `ChatbotWidget.tsx:323-352` |
| S4 | 🟡 | `BackgroundVideo` paints three large amber/emerald/blue blur blobs behind dark screens — decorative glow the project's own DESIGN.md forbids | `BackgroundVideo.tsx:20-26` |
| S5 | 🟡 | Hardcoded `className="dark"` + `bg-black` in `layout.tsx` forces dark before hydration; theme then set in a `useEffect` → flash and a broken "light" first paint | `app/layout.tsx`, `page.tsx:111-120` |
| S6 | 🔴 | **Logout is fake**: clearing the user (or first visit) auto-logs-in a default ADMIN (`setDefaultUser`) instead of showing the login page | `page.tsx:124-136, 150-159` |
| S7 | 🟡 | 4 "hub" tab groups duplicate existing tabs behind sub-tab pills — extra navigation state, unreachable from sidebar | `page.tsx:529-648` |

### 4.2 Operations Map & Fleet (overview) — `before/desktop-overview.png`

- 🟠 **Monospace prose**: "Kumon Wedding Banquet Corridor & Kathgodam Railhead", "data.gov.in & NITI Aayog Verified", "TSP MULTI-DROP WAYPOINTS ACTIVE" — system-y copy in mono font (`OperationsMap.tsx`).
- 🟠 Region appears **twice**: header dropdown and in-card segmented tabs; both dispatch the same `regionChanged` event.
- 🟡 Four map layer pills + filter pills + "Open in Google Maps" all compete at the same level; right rail stacks 6 bordered boxes (venue, surplus, allocation, runner, window, CTAs) each with its own border — box-in-box-in-box.
- 🟡 Metric tiles at bottom are cut off on load ("AVAILABLE…" tile partially hidden) — grid overflow.

### 4.3 Rescue Batches — `before/desktop-batches.png`

- 🔴 **Fake countdown data**: table shows "0h 0m" for 7 of 8 rows, and the RescueClock hero shows `00:00:00` with a red "CRITICAL PRIORITY" alarm for a batch that is DISPATCHED. Verified via live API: every seeded batch has `seconds_remaining: 0` because `backend/app/api/surplus.py:36` clamps to `max(0, seconds_rem)` and seed data is 2 days old. The UI presents stale data as a live emergency.
- 🟠 Header "FOOD RESCUE BATCH REGISTRY & STATE MACHINE — Active tracking across 11 finite state transitions…" (uppercase + technical); mono "RESCUECLOCK™ ENGINE" panel.
- 🟠 Status badges mix three visual languages (green bordered, neutral rounded-md, red square — `BatchList.tsx:137-147`); MATCH / PASSPORT row buttons differ in style from each other (`rounded-lg` vs square).
- 🟡 Row selection has a red left border even when the reason is just "selected".
- 🟡 Amber "fallback pathway" info box uses amber-tinted background inconsistent with anything else.

### 4.4 7-Factor Matching — `before/desktop-matching.png`

- 🟠 Whole screen set in monospace (subtitle "Multi-criteria 7-factor algorithmic ranking and knapsack allocation engine.", "Demand: 99 meals", "Capacity: 120").
- 🟠 Suggested-allocation tiles show huge green "80 MEALS" but rows 2–4 show "0 MEALS" — reads as failure; no explanation that allocation happens on confirm.
- 🟡 "RECEIVER_SHELTER" snake-case enum shown raw to users; `Why This Match?` affordance exists (good) but is styled as plain mono text.
- 🟡 Top-up chips ("+35 from Rebel Cloud Kitchen") are green/amber bordered boxes with unclear clickability.

### 4.5 Courier Dispatch — `before/desktop-dispatch.png`

- 🟠 **One white banner card on an otherwise all-black screen** ("DISPATCH BROADCAST DELIVERED…") — a third surface color with no token behind it (`DispatchTracker.tsx`).
- 🟡 Mission progression stepper is good conceptually; stage cards use `PENDING` gray uppercase + white active card — inconsistent with badges elsewhere.
- 🟡 "Rapid Courier Driver Console", "Blinkit & Rapido model: auto-dispatch…" — internal jargon in the description line.

### 4.6 NGO Demands & Intake (receivers) — `before/desktop-receivers.png`

- 🟠 8 NGO cards in a 4-col grid each with a "99% RELIABLE" mono badge + "Need: 337 meals • Max: 450" mono stats — repeated identical containers (the "repetitive card grid" anti-pattern); no search/filter/sort despite being a directory.
- 🟡 Two tabs "AVAILABLE SURPLUS BATCHES (APPLY)" / "INBOUND RESCUE DELIVERIES (0)" have an inline "134 Batches" counter crammed next to them.
- 🟡 "Golden Hour: 85 mins safe" — invented metric label in mono.

### 4.7 Impact & CSR Analytics — `before/desktop-analytics.png`

- 🟠 **"AAPKA AAHAR THREE-LAYER PRODUCT ARCHITECTURE" marketing block with "COMMERCIAL B2B ARCHITECTURE" badge** — pitch-deck content inside a daily workflow screen.
- 🟠 Metric numbers in three different colors (green 5070, cyan 2129.4 kg, amber 18.4m, green ₹12.50) — color used decoratively, not semantically.
- 🟡 Mono audit-timeline headers; "SECTION 80G CORPORATE CSR IMPACT & TAX INCENTIVE SUMMARY" uppercase title.

### 4.8 Login — `before/desktop-login.png`

- 🔴 Cannot be reached by logging out (S6) — only via incognito/localStorage clearing; a user testing "Log out" never sees it.
- 🟠 16 mono usages, gradient hero, uppercase marketing lines.

### 4.9 Mobile 390×844 — `before/mobile-*.png`

- 🔴 Persona pill in the header wraps "CENTRAL ADMIN COMMAND TOWER ⇄ Switch Role" across **4 lines**, consuming ~15% of viewport height.
- 🟠 Sidebar drawer works, but item list is 22 text rows with no icons — slow to scan one-handed.
- 🟠 Region card on overview stacks three controls (map-pin box, verified badge, 4-tab region switcher) before any map appears — first useful content is below the fold.
- 🟡 FABs (WhatsApp + AaharBot) cover ~180×90px of the map area; map cannot be panned under them.
- 🟡 Tables horizontally scroll (`overflow-x-auto`) without any scroll affordance.

---

## 5. Cross-cutting themes → root causes

| Theme | Evidence | Shared root cause | Fix locus |
|---|---|---|---|
| **Theme incoherence** | 258 hardcoded hexes; white banner card on black screen; amber vs blue vs green accents | Token variables exist (`globals.css`) but components hardcode `#0a0a0a`/`#141414` and tailwind has fake token names (`electricBlue: gray`, `saffron: white`) | `globals.css` + `tailwind.config.ts` token reset; legacy names remapped to real tokens so all screens inherit |
| **Typography failure** | 310 mono usages, 404 sub-12px texts, 216 uppercase blocks | No type scale; SF Pro loaded from a third-party CDN (`fonts.cdnfonts.com`) that can silently fail; no Devanagari fallback stack | `@font-face`-free self-hosted Inter + Noto Sans Devanagari via `next/font`; shared `.ui-page-title/.ui-page-desc/.ui-section-label` classes |
| **No shared controls** | Every component invents its own button (compare BatchList row buttons vs MatchingView chips vs header pills) | Zero shared primitives; no `components/ui.tsx` | New `.ui-btn/-primary/-secondary/-ghost/-danger`, `.ui-input`, `.ui-badge`, `.ui-table`, `.ui-tab` in `globals.css` `@layer components` |
| **Hierarchy inversion** | Giant uppercase titles; descriptions longer than titles; marketing block on analytics | Each screen hand-rolls its header | `PageHeader` primitive (16–18px sentence-case title, 13px muted description, actions slot) |
| **Widget pollution** | 14 fixed elements, 7 components | FABs positioned independently with magic offsets | Single bottom-right stack (chat FAB, WhatsApp FAB above it, 12px gap), never overlapping table regions |
| **Motion noise** | 24 pulse + 6 ping + 4 bounce + radar/audio loops | No motion policy, no reduced-motion support | Keep radar on live map + spinner on loading only; global `prefers-reduced-motion` block |
| **Dead / duplicated navigation** | Navbar.tsx unused; 4 hub aliases duplicate tabs; region control duplicated | Accreted hackathon layers | Delete Navbar usage path, keep hubs only as chatbot targets, one region control |
| **Truthfulness** | Fake "0h 0m" countdowns; fake logout; "99% RELIABLE" badges | UI renders placeholder values as real | Render "—" when `seconds_remaining === 0` and status ≠ DELIVERED; restore real login gate; document backend fix |

---

## 6. Accessibility & i18n notes

- **Focus**: no global focus-visible ring; many interactive `<div onClick>` (e.g. sidebar user card `Sidebar.tsx:257`) are not keyboard reachable. Fix: `:focus-visible` rule + real `<button>`s in refactored shell.
- **Contrast**: `text-neutral-500` on `#0a0a0a` ≈ 4.0:1 (borderline); the new token system targets ≥ 4.5:1 for body text in both themes.
- **Hindi**: current SF Pro CDN stack has no Devanagari coverage → falls to system fonts inconsistently; Noto Sans Devanagari now self-hosted. All new labels wired through `lib/i18n.ts` (925 keys).
- **Numerics**: countdowns/IDs should use `font-variant-numeric: tabular-nums` (added to `.ui-table .num`, `.ui-stat-value`) rather than full monospace.

---

## 7. Verified design references

Accessed 2026-09-12 via live fetches. (Linear was attempted and returned server errors — excluded.)

### 7.1 Shopify Polaris — Data table & list patterns
**URL:** https://polaris.shopify.com/components/data-table (301 → https://shopify.dev/docs/api/polaris)
Patterns observed and adopted:
- Sentence-case column headers (not uppercase) — applied to `.ui-table thead th`.
- Numeric columns right-aligned with tabular figures — `.ui-table .num`.
- Row hover + selected states as *background* changes, not colored borders — `.ui-table tbody tr:hover/.is-selected`.
- Keep actions per-row minimal; promote the batch-level primary action to the header — `PageHeader` actions slot + ≤2 `.ui-btn-sm` per row.
- Total/summary rows visually separated — used for the RescueClock hero (summary) vs table (detail).

### 7.2 Vercel Geist — Colors
**URL:** https://vercel.com/geist/colors
Patterns observed and adopted:
- **Two background levels only** (page background vs card background) — maps to `--bg-primary` / `--bg-surface`; kills the box-in-box-in-box right rail on overview.
- Gray scale for text hierarchy instead of pure black/white — `#101828 / #344054 / #667085` on light, `#F2F4F7 / #C7CEDA / #8A94A6` on dark.
- **Border-first elevation**: 1px borders for separation; shadows reserved for overlays (modals, popovers, FABs) — `--shadow-card` vs `--shadow-overlay`.
- Semantic colors used sparingly and consistently (success/warning/danger/info) — `.badge-*` classes.

### 7.3 Internal reference — the project's own `DESIGN.md`
The repo already contained a written spec (Inter, slate surfaces, blue-600 `#2563EB` primary, natural shadows, "no faux-cyberpunk glowing borders") that was never implemented. The redesign treats this document as the third reference and implements it, rather than importing a third external identity.

---

## 8. Prioritized findings register (for the fix phase)

| P# | Fix | Addresses | Where |
|---|---|---|---|
| P0 | Token reset (light default, slate-dark option), legacy token remap | F1, S4, S5 | globals.css, tailwind.config.ts, layout.tsx |
| P0 | Type system: Inter + Devanagari, shared title/desc/label classes | F2, F3, F4 | globals.css, layout.tsx |
| P0 | Shell rebuild: single header (screen title, region, language, theme, account), icon sidebar, one region control, remove duplicate Switch Role | S1, S2, S7 | page.tsx, Sidebar.tsx |
| P1 | Shared primitives `.ui-btn/.ui-badge/.ui-table/.ui-input/.ui-tab` + `PageHeader`/`EmptyState`/`Stat` | F3, F4, control chaos | globals.css, components/ui.tsx |
| P1 | Floating widget consolidation | F7, S3 | ChatbotWidget, WhatsAppRescueBar |
| P1 | Truthful data: "—" for zero countdowns; remove CRITICAL alarm styling on dispatched batches | §4.3 | BatchList, RescueClock (+ backend documented) |
| P2 | Screen refactors: Batches, Matching, Dispatch, Receivers, Analytics (delete marketing block), Report Surplus, Login | §4.4–4.8 | respective components |
| P2 | Mobile header collapse, map-card stacking, FAB exclusion zones | §4.9 | page.tsx, OperationsMap |
| P3 | Dead code removal (Navbar.tsx), hub-alias cleanup, focus/keyboard pass | §5, §6 | components/ |

---

## 9. Baseline screenshot index

All in `design-audit/before/`, captured 2026-09-12, ADMIN persona, seeded dataset:

| File | Viewport | Screen |
|---|---|---|
| `desktop-overview.png` | 1440×900 | Operations Map & Fleet |
| `desktop-batches.png` | 1440×900 | Rescue Batches |
| `desktop-prediction.png` | 1440×900 | Surplus Predictor ML |
| `desktop-matching.png` | 1440×900 | 7-Factor Matching |
| `desktop-dispatch.png` | 1440×900 | Courier Dispatch |
| `desktop-passport.png` | 1440×900 | Food Passport QR |
| `desktop-receivers.png` | 1440×900 | NGO Demands & Intake |
| `desktop-analytics.png` | 1440×900 | Impact & CSR Analytics |
| `desktop-integrations.png` | 1440×900 | Multi-Channel Integrations |
| `mobile-overview.png` | 390×844 | Operations Map & Fleet |
| `mobile-batches.png` | 390×844 | Rescue Batches |
| `mobile-matching.png` | 390×844 | 7-Factor Matching |
| `mobile-dispatch.png` | 390×844 | Courier Dispatch |

(`desktop-login.png` in the same folder shows the post-reload overview, which is itself evidence
of finding S6 — the login page cannot be reached via logout.)
