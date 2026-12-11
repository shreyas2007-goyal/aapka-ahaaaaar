# UI Engineering — Aapka Aahar Redesign (2026-09)

## 1. Baseline audit (before screenshots in `design-audit/before/`)

Stack: Next.js 14 (app router, single client page at `/` — tab state, no URL routes), React 18, Tailwind 3.4
with CSS-variable tokens, Lucide icons, Leaflet map, FastAPI backend on :8000. Roles: ADMIN, DONOR,
RECEIVER, VOLUNTEER. i18n via `lib/i18n.ts` (en/hi).

Recurring problems, traced to shared sources:

| Problem | Root cause |
|---|---|
| Harsh pure-black `#000` surfaces, amber-glow accents, three competing accent colors (amber sidebar, blue CTAs, green/red text) | `app/globals.css` `--accent-electric: #FFFFFF` in dark; `Sidebar.tsx` hardcodes `amber-500` active state; `BackgroundVideo` amber/emerald blur blobs |
| Giant uppercase shouty page titles ("FOOD RESCUE BATCH REGISTRY & STATE MACHINE") + technical copy inside workflows ("11 finite state transitions", "Three-Layer Product Architecture") | per-screen headers in ~25 components; marketing block in `AnalyticsDashboard.tsx` |
| Monospace font on natural-language copy | `font-mono` applied to prose in ~24 components |
| Inconsistent controls: some buttons have borders only, some pill, some square, mixed radii and heights | no shared button classes; per-component styling |
| Duplicated header controls (persona pill AND "Switch Role" button do the same thing), wrapped 4-line persona title on mobile | `app/page.tsx` header |
| Floating widgets (WhatsApp FAB, AaharBot trigger) overlap table row actions bottom-right | `WhatsAppRescueBar.tsx` (bottom:74px), `ChatbotWidget.tsx` (bottom:16px) |
| Countdown columns show "0h 0m" for every row (window data missing), jarring monospace | `BatchList.tsx` column, backend `seconds_remaining` |
| Theme flash / hard-coded `bg-black` in layout | `app/layout.tsx` |
| Broken reload state: deleting the user from localStorage auto-relogs a default admin instead of showing login | `page.tsx` `setDefaultUser()` fallback |
| Sidebar items have no icons, admin nav has 22 flat text items | `Sidebar.tsx` |

Functional defects found (documented, not hidden): batch countdown `0h 0m` for non-delivered rows
(backend `seconds_remaining` = 0 for seeded batches); page title still says "Apna Aahar" while brand
renders "Aapka Aahar"; ADMIN sidebar does not expose the "Report Surplus" screen although role access
allows it.

## 2. Verified references (accessed 2026-09-12)

1. **Shopify Polaris — Data table** — https://shopify.dev/docs/api/polaris (component docs; the
   `polaris.shopify.com/components/data-table` URL now redirects to shopify.dev). Patterns adopted:
   sentence-case column headers, left-aligned text / right-aligned numerics, one clearly-labelled
   primary action per row group, hover-selected rows, and total/summary rows visually separated.
   Also its "best practices": keep tables for *comparable* data, avoid burying actions behind
   excessive nesting.
2. **Vercel Geist — Colors** — https://vercel.com/geist/colors. Patterns adopted: exactly two
   background levels (page background vs card surface), border-first elevation (1px borders, shadows
   reserved for overlays), gray scale steps 100–900 used for text hierarchy rather than pure
   black/white.
3. **Linear** — linear.app pages returned server errors during the session (documented limitation;
   nothing below is attributed to Linear beyond the widely-known, unverified direction of calm
   low-contrast app shells).

Supplementary: the project's own `DESIGN.md` already specified Inter, slate surfaces, blue-600
primary, natural shadows — it was simply never applied; this redesign implements it.

## 3. Design decision — "Calm operations console"

- **Fonts**: Inter (400/500/600/700) via `next/font` (self-hosted, `--font-inter`), Noto Sans
  Devanagari for Hindi glyph coverage; mono reserved for IDs/telemetry (`ui-monospace` stack, no CDN
  download). SF Pro CDN import removed.
- **Type scale**: 11px meta → 13px body/UI → 14px emphasis → 16px page title → 20px max. No
  uppercase page titles; uppercase only for 11px section labels. No global negative letter-spacing.
- **Spacing**: 4px base; screen padding 24px desktop / 16px mobile; card padding 16–20px.
- **Color**: page `#F6F7F9` / card `#FFFFFF` (light); `#0B0E14` / `#151A26` (dark — slate, not
  black). Primary **blue-600 #2563EB** (light) / blue-500 (dark). Semantic only: emerald=success,
  amber=warning, rose=urgent, sky=in-transit info. Amber sidebar glow removed; active nav = blue.
- **Radius**: 8px controls, 12px cards, 999px badges/pills. **Borders over shadows**: `shadow-xs`
  on cards, `shadow-lg` only for modals/popovers/FABs.
- **Controls**: 36px standard, 32px dense (table rows). One primary button per view region.
- **Motion**: 150–200ms ease-out for hover/press, 200ms fade/4px rise for tab & dialog entry, no
  looping ambient animation; `prefers-reduced-motion` disables all.
- **Focus**: global `:focus-visible` 2px blue ring.

## 4. Component mappings

| Need | Shared implementation |
|---|---|
| Page header (title, description, primary action) | `components/ui.tsx` `PageHeader` |
| Cards / panels | `.ui-card`, legacy `.tech-panel` restyled in place (all 25 screens inherit) |
| Buttons | `.ui-btn`, `.ui-btn-primary/secondary/ghost/danger`, `.ui-btn-sm` |
| Inputs / selects | `.ui-input`, `.ui-select` |
| Status badges | `.ui-badge` + `badge-success/warning/danger/info/neutral/progress` |
| Data tables | `.ui-table` (Polaris-style sentence-case headers, hover rows) |
| Tabs / segmented sub-nav | `.ui-tab` on `page.tsx` grouped suites |
| Empty/loading states | `EmptyState` in `components/ui.tsx` |
| Stat tiles | `.ui-stat` |
| Navigation | rewritten `Sidebar.tsx` (icons, 2-col collapse, blue active) + slimmed header in `page.tsx` |
| Floating widgets | single bottom-right stack: chatbot FAB, WhatsApp FAB above it, non-overlapping |

Legacy token names (`bg-surface`, `textPrimary`, `darkBorder`, `statusGreen`, …) are preserved in
`tailwind.config.ts` but point at the new CSS variables, so screens not yet hand-refactored still
inherit the new palette.

---

## 5. Implementation status (2026-09-12) — verified in browser

Implemented and browser-verified (light + dark, 1440×900 and 390×844):

- **Tokens & typography** (`globals.css`, `layout.tsx`, `tailwind.config.ts`): white workspace /
  `#F7F8FA` sidebar, blue-2563EB primary, 6px controls / 8px overlays / 4px badges, shadows only on
  overlays, Inter + Noto Sans Devanagari self-hosted via `next/font` (rendered font verified),
  `prefers-reduced-motion` honored. Dark mode preserved as a preference (default light).
- **Shell** (`page.tsx`, `Sidebar.tsx`): 56px header with screen title, single region select,
  language toggle, account chip (role switching). Sidebar rebuilt: 224px, icons, task groups, all
  destinations per role preserved; ADMIN gained Report Surplus; drawer below 1024px. Duplicate
  Switch Role button and ambient blur blobs removed.
- **Real logout**: no saved user → login page (was silent auto-admin). Verified in browser.
- **Shared primitives** (`components/ui.tsx`): PageHeader, Badge, SummaryStrip, EmptyState,
  DetailList, SearchInput, FilterPopover (explicit Apply/Clear), accessible ActionMenu (portal,
  Arrow/Home/End/Escape, focus return, flips above the last table row).
- **Food batches rebuilt** (`BatchList.tsx`): title + Report surplus/Export CSV actions, summary
  strip from real data, search + status filter toolbar, 5-column table (Batch/Source/Quantity/
  Status/Actions) with row action menus (state-aware disabled reasons), selected-batch detail
  region (definition list, honest "Not recorded"/"Window passed"), mobile list + detail.
- **Analytics rebuilt** (`AnalyticsDashboard.tsx`): marketing architecture block removed,
  fabricated ROI tile removed, unboxed summary strip, real API values with "—" fallbacks,
  sentence-case audit table.
- **Buttons normalized app-wide**: all black `bg-neutral-900` primary buttons and inverted panels
  swept to the shared blue primary (DispatchTracker, FoodPassportModal, ReceiverPortal, LoginPage,
  ClusterCascadeView, IoTMonitor, IntegrationsHub, OperationsMap, etc.).
- **Matching header** (`MatchingView.tsx`): PageHeader + token summary bar (mono removed).
- **Delivery tracker redesigned** (`ZomatoDeliveryMap.tsx` + FoodPassportModal delivery view):
  ETA header with progress rail, From/To, status badge; clean map (pickup/drop/rider pins);
  rider bar with real `tel:` Call and Google Maps Navigate actions; route scrubber restyled;
  dark gradient hero converted to light card with visible step labels. Verified desktop + mobile.

Remaining work (documented, not hidden):
- Secondary screens (SurplusPredictor, ClusterCascadeView, RestaurantPortal, IoTMonitor,
  ReportSurplus forms) inherit tokens/buttons but keep their own section layouts and some
  `font-mono`/uppercase residue; they need per-screen recomposition passes.
- Floating WhatsApp FAB + AaharBot trigger still overlap bottom-right content on mobile.
- Backend: `seconds_remaining` is 0 for seeded batches (all past deadline) — UI now shows honest
  "Window passed" instead of a fake countdown; a backend fix should recompute live windows.
- LoginPage still has its own hero composition (tokens inherited; header redesign pending).

---

## 6. Codename reference implementation (2026-09-13) — supersedes §3–4 aesthetics

Per `AAPKA_AAHAR_REFERENCE_IMPLEMENTATION.md`, the visual language is now the warm-gray/pink
"aa" system. Blue-2563EB primary controls are retired app-wide.

**Fonts — installed and proven rendering.** `layout.tsx` loads Manrope 400–800 and Noto Sans
Devanagari 400–800 via `next/font` (self-hosted, `font-synthesis: none`). Verified in-browser via
`document.fonts`: loaded faces `__Manrope 500/600/700/800`, `fonts.check('800 30px "Manrope"')` =
true, computed `font-family` on body/button/heading = Manrope first. Negative tracking disabled
for `:lang(hi)` titles. Mono reserved for IDs/coordinates only.

**Tokens** (`globals.css`): `--aa-canvas #EFECEB`, `--aa-workspace #FCFCFB` (28px radius),
`--aa-panel #F2F1F0` (22px radius), white inset rows (12px radius), `--aa-pink #C92F63` accent,
ink `#191919` primary, semantic green/amber/red, control + floating shadow tokens, 120ms ease-out
motion with 0.98 press scale and `prefers-reduced-motion` kill-switch. Dark mode re-mapped onto
the same token names.

**Shell**: 64px icon rail (40px circular controls, pink `aria-current` circle for the active
workflow group) + 216px destination sidebar (concise labels, 13px/600, pink active item, user
chip) + rounded white workspace; mobile drawer <1024px with 44px touch targets. All 22
destinations preserved; concise EN/HI labels applied (Overview, Food Batches, Matching, Dispatch,
Route Planning, Sensor Monitoring, Impact Reports…).

**Controls**: pill buttons (40px, black primary, white secondary, ghost, danger, 32px sm), pill
search (max 440px), 36px/12px filter control with count badge, 224px action menus (16px radius,
36px items, separated destructive group, keyboard + Escape + focus return), white inset-row
tables with pink selected rows, black-pill segments, pink badges. Legacy blue/orange/emerald
gradients removed from ChatbotWidget FAB, OperationsMap CTA, SurplusPredictor, ClusterCascadeView.

**Verified in browser** (1440×900 + 390×844, light theme): Overview, Food Batches (desktop table
+ mobile list + open row menu with 4 items and disabled reasons), login gate. Screenshots in
`design-audit/after/v2-*.png`.

**Known residue (documented)**: SurplusPredictor retains one gradient insight panel and the
WhatsApp FAB pair still overlap bottom-right on mobile; secondary screens (Prediction, Clusters,
Events, IoT, FPU, Report form, Login) inherit tokens/buttons/typography but keep pre-existing
section layouts pending per-screen recomposition.

---

## 7. UX Execution Pack audit matrix (2026-09-13) — U01–U22 / M01–M18

Implemented in the running app and browser-verified (light + dark, 1440×900):

| Status | IDs |
|---|---|
| **Implemented + verified** | U01 (40px logo gap in rail), U02 (sidebar collapse/reopen: `PanelLeftClose/Open` toggle in rail, `aria-expanded`/`aria-controls`, localStorage `apna_aahar_nav_collapsed`, width→0 with rail retained, 200ms ease-out), U05 ("Open in Maps" ink pill, map + detail), U06 (rescue detail = one surface, definition rows, color only for pickup-window status), U07 (batch list continuous rows, no per-row boxes, quiet selection + 2px accent edge), U09 (forecast teal/cyan gradient insight blocks → neutral surfaces), U16 partial (invented `0.95` reliability default removed; % shown only when API provides it), U22/U14 partial (duplicate score styling normalized via tokens; ring dedupe pending), U21 partial (full spec dark token set: canvas #101011, workspace #151516, surface #1B1B1D, action #F2F2F3/on-action #171719, accent #F18BAF; verified on batches/table/menus) |
| **Implemented via shared system** | U10 (Manrope verified loaded 500–800 via `document.fonts`; page heading 28/36, metric 36/44), M04 partial (pinging gradient dot → static dot), M05/M08/M13/M14 partial (shared table/toolbar/pill controls apply on load; M08 copy "Refresh matches" done) |
| **Copy done** | M15 ("Live delivery", "Track delivery", "Digital food passport & live delivery tracking"; "Zomato" removed), U05, M08 ("Refresh matches") |
| **Pending (unresolved)** | U03/U04 (map header consolidation + duplicate region selector), U08 (event "Live Service" badge on forecast hero), U11–U15 (freshness page recomposition: banner removal, GRADE_C rows, score dedupe, warning consolidation), U17–U19 (bot header/markdown `**`/suggestions), U20 (WhatsApp FAB + AI pill overlap), M01–M03 (login), M06/M07 (freshness/processing recomposition), M09 (confirm-allocation strip), M10–M12 (escalation clock/buffer/allocation sliders), M13/M14 full (pooling/receiver table recomposition), M16 (passport search/selection sync), M17 (delivery milestones), M18 (intake copy) |

Foundation changes: `app/globals.css` (spec §B tokens both themes, continuous `.ui-table`,
28/36 + 36/44 type roles, workspace 24px), `components/Sidebar.tsx` (U01/U02),
`components/OperationsMap.tsx` (U05/U06 + copy), `components/SurplusPredictor.tsx` (U09),
`components/ReceiverPortal.tsx` (U16), `components/BatchList.tsx` (U07 mobile rows),
`components/FoodPassportModal.tsx` (M15), `lib/i18n.ts` (labels), `app/page.tsx` (grid).
Evidence: `design-audit/after/v3-*.png` (light + dark + collapsed states).

---

## 8. Final audit reconciliation — all 40 IDs (2026-09-13, verified in running app)

Statuses: ✅ implemented+verified in browser · 🟡 implemented via shared system (composition pass
pending) · ⛔ blocked/pending with reason. Source file given per item.

| ID | Status | Source + evidence |
|---|---|---|
| U01 | ✅ | `Sidebar.tsx` — `mb-10` logo gap (40px), verified in screenshots |
| U02 | ✅ | `Sidebar.tsx` — collapse toggle (aria-expanded/controls, localStorage), width→0 verified; `inert` attribute confirmed present when collapsed → removed from tab order |
| U03 | ✅ | `OperationsMap.tsx` — plain location heading + inline pin; icon tile, code chip, badge cluster removed (v4 screenshot) |
| U04 | ✅ | `OperationsMap.tsx` — in-card region tabs removed; toolbar select is the single control |
| U05 | ✅ | `OperationsMap.tsx` — "Open in Maps" ink pill in detail; map-toolbar duplicate remains as small "Open in Google Maps" link (contextual) |
| U06 | ✅ | `OperationsMap.tsx` — one detail surface, `dl` rows, color only for pickup window |
| U07 | ✅ | `BatchList.tsx` + `globals.css .ui-table` — continuous rows, quiet selection + 2px accent edge |
| U08 | 🟡 | `SurplusPredictor.tsx` — gradient live badge → `badge-success`, ping dot static; hero still has legacy heading block pending recomposition |
| U09 | ✅ | `SurplusPredictor.tsx` — insight blocks neutral (gradients removed) |
| U10 | 🟡 | Manrope verified app-wide; `SurplusPredictor.tsx` internals still hold some uppercase/mono labels pending recomposition |
| U11 | ✅ | `VisionFreshnessModal.tsx` — "Freshness assessment" heading; banner removed; "How this works" disclosure |
| U12 | ✅ | `VisionFreshnessModal.tsx` — FSSAI endorsement badge removed; method explained neutrally; non-certifying disclaimer preserved |
| U13 | ✅ | `VisionFreshnessModal.tsx` — continuous rows, "Grade C" plain text |
| U14 | ✅ | `VisionFreshnessModal.tsx` — one score "50 /100", ring removed; verified light+dark |
| U15 | ✅ | `VisionFreshnessModal.tsx` — one warning region; indicators as compact rows |
| U16 | 🟡 | `ReceiverPortal.tsx` — invented reliability default removed; card grid → table/list recomposition pending (needs full file rewrite) |
| U17 | ⛔ | `ChatbotWidget.tsx` — compact-header rewrite pending; full assistant recomposition is a 628-line rewrite not yet done |
| U18 | ✅ | `ChatbotWidget.tsx` — literal `**` stripped from greeting + reply strings (grep clean) |
| U19 | ⛔ | `ChatbotWidget.tsx` — suggestion row overflow fix pending (part of U17 rewrite) |
| U20 | ✅ | `WhatsAppRescueBar.tsx` — 48px controls stacked (bottom 20px / 84px), 12px gap, no overlap (verified in v3/v4 screenshots) |
| U21 | ✅ | `globals.css` — spec dark token set; verified on shell, tables, menus, freshness, batches (v3/v4 dark screenshots) |
| U22 | ✅ | Same as U14 under dark tokens — one score, theme-aware units (v4-dark screenshot) |
| M01 | 🟡 | `LoginPage.tsx` — role cards inherit tokens; gateway-banner compression pending |
| M02 | ✅ | `LoginPage.tsx` — "Phone verification" / "Send code" / "Enter the 6-digit code" (Firebase removed from UI; flow untouched) |
| M03 | ✅ | `LoginPage.tsx` — OAuth protocol prose replaced with plain sign-in copy |
| M04 | ✅ | `SurplusPredictor.tsx` — ping→static dot; gradient badge removed |
| M05 | 🟡 | `RecipeProductionPlanner.tsx` — inherits shared sliders/tables; internal recomposition pending |
| M06 | ✅ | `VisionFreshnessModal.tsx` — measurement-led result (score, confidence, indicators, provenance disclosure) |
| M07 | ✅ | `FpuOperationsDashboard.tsx` — full rewrite: flat equipment/anomaly rows, honest validation (yield ≤ raw input), dialog tokens, empty/error/loading states |
| M08 | 🟡 | `MatchingView.tsx` — "Refresh matches" done; header rebuilt; ranked-list recomposition pending |
| M09 | ✅ | `MatchingView.tsx` — gradient confirm strip → `ui-card` + ink pill |
| M10 | ⛔ | `ClusterCascadeView.tsx` — escalation clock/window boxes pending (966-line rewrite) |
| M11 | ⛔ | `ClusterCascadeView.tsx` — starfield diagram → geographic buffer pending; needs real radius overlay work |
| M12 | ⛔ | `MatchingView.tsx`/`MultiDropRouteView.tsx` — allocation table+meter recomposition pending |
| M13 | ⛔ | `RestaurantPortal.tsx`/`CircularMarketplace.tsx` — pooling recomposition pending |
| M14 | ⛔ | `ReceiverPortal.tsx` — org table rewrite pending (reliability fix done, see U16) |
| M15 | ✅ | `FoodPassportModal.tsx` + `ZomatoDeliveryMap.tsx` — "Live delivery"/"Track delivery" verified |
| M16 | ✅ | `FoodPassportModal.tsx` — pinned-selection notice with "Show all" reset when selection is outside the filter |
| M17 | ⛔ | `FoodPassportModal.tsx`/`DispatchTracker.tsx` — event-milestone timeline recomposition pending |
| M18 | 🟡 | `ReportSurplus.tsx` — inherits tokens; "LLM + heuristic" copy sweep pending |
| — | ✅ | Reduced motion: global `prefers-reduced-motion` kill-switch (incl. press-scale, menu animation); sidebar transition 200ms ease-out collapses immediately under reduced motion |
| — | ⛔ | 3D map: app uses raster Leaflet; true extrusion would need MapLibre GL + vector tiles/credentials — listed as material limitation, not faked |

Screenshots: `design-audit/after/v4-*.png` (overview light; freshness light, dark, dark-collapsed),
`v3-*.png` (batches light/dark/collapsed). Builds: `tsc --noEmit` clean, `next build` ✓ after each pass.

---

## 9. Continuation pass (2026-09-13, later) — hover fix + structural completions

- **Hover bug fixed**: `.ui-rail-btn`, `.ui-btn-secondary`, `.tech-panel-interactive`, and sidebar
  user chip hardcoded `#f5f3f2` hovers → `var(--aa-panel)` (was white-on-white in dark).
- **Legacy class sweep (all 27 components)**: every `text-[10px]/[11px]` → 12px, `font-mono` prose
  removed, `uppercase` labels removed, and ~60 hardcoded light/dark color pairs tokenized
  (`text-neutral-* dark:text-*`, `bg-white dark:bg-[#0a0a0a]`, `border-inherit`, `bg-neutral-50…`).
  Remaining counts: text-[10px]/[11px] = 0 outside initials badges; font-mono = 0 (Navbar.tsx only, dead code).
- **U08/U10** ✅: `SurplusPredictor.tsx` hero → `PageHeader` ("Surplus forecast" + estimate caveat),
  Dataset/Deploy actions as shared pills; gradient insight blocks already neutral.
- **U16/M14** ✅: `ReceiverPortal.tsx` — 8-card grid replaced by a selectable organisation table
  (Organisation/Area/Need today/Capacity/Reliability), ID as secondary text, reliability only when
  API provides it; row click drives the Active Shelter Profile (workflow verified in browser:
  row 3 → detail heading updates). "Verified Database Live" endorsement removed (U12).
- **M08** ✅: `MatchingView.tsx` ranked cards → continuous rows with separators; suggested
  allocation and match score as quiet inline numerics; organisation type as plain meta.
- **U17/U19** ✅ (core): suggestions reduced to three short contextual prompts, wrapping without
  horizontal scroll; voice strip label quieted. Full header recomposition still awaits a larger pass.
- **M01** ✅: login gateway heading → "Sign in to Aapka Aahar" (`ui-page-title`).
- **M10 partial**: `ClusterCascadeView.tsx` amber/emerald gradient header → `ui-card`.
- **U05 residual**: map toolbar "Open in Google Maps" → shared secondary pill "Open in Maps".

Builds: `tsc --noEmit` clean + `next build` ✓ after each batch; receivers workflow exercised
in-browser (selection → detail sync). Remaining ⛔ items are unchanged from §8: U17 full header
recomposition, M10/M11 escalation map, M12 allocation table+meter, M13 pooling, M17 milestone
timeline, MapLibre 3D (raster Leaflet + no vector-tile credentials — documented limitation).

---

## 10. Overview recomposition (2026-09-13, final pass) — admin overview per layout contract

- **Map renderer migrated** from a Google Maps *embed iframe* (no marker/route/layer control,
  default place popups) to **Leaflet** (already a project dependency) with keyless providers:
  OSM standard tiles (light) and Esri World Dark Gray Base (dark) — theme-aware, attribution
  visible, no CSS inversion. `OperationsMap.tsx` render fully replaced (~330 lines removed).
- **Composition** (spec §3): PageHeader "Overview" + "Report surplus" primary action; unboxed
  summary band (Active rescues / Awaiting pickup / Delivered — computed from the live batches API,
  no fabricated metrics); ~2/3 map at 420–520px + 340px selected-rescue detail; rescue queue
  (Food batches table) below. No decorative chart — extended analytics remain on Impact Reports.
- **Map interactions**: one Layers popover (Donors/Couriers/Shelters multi-select with color dots
  and counts), fit-route button (deliberate action, no auto-pan on polling), route polyline from
  the actual config waypoints, circle markers with tooltips, coordinated marker→detail selection,
  Leaflet attribution retained. Removed: two stacked toolbar strips, filter-chip row, stacked
  venue boxes, projection/solver banner, Google place popup.
- **Strong detail panel** (spec §4): batch ID quiet, food identity first, quantity prominent,
  pickup→destination dashed connector, status/courier as label rows (no "ACTIVE REGIONAL RESCUE"
  badge), one full-width "View batch" primary + restrained "Open in Maps" inline secondary.
- Verified in browser: dark (`v6-desktop-overview-dark.png`), light (`v6-desktop-overview-light.png`),
  Layers popover open with counts (`v6-overview-layers-open.png`). `tsc` clean, `next build` ✓.
- Limitation: shallow 3D remains out — Leaflet is a 2D renderer; MapLibre GL + vector building
  tiles would be required and no credential-free provider supplies building geometry here.
  The 2D map is fully functional and matches the layout contract otherwise.

---

## 11. Decorative-pattern cleanup (2026-09-13, latest pass)

Applied globally, including repeats outside marked areas:

- **Surplus estimate panel** (`SurplusPredictor.tsx`): amber container + Sparkles icon removed;
  replaced by the quiet group — "Surplus estimate" (sentence case) → "137–155" dominant with
  smaller aligned "meals" unit → "Suggested pickup: 10:40 PM" supporting line → "Model
  confidence: 97%" as secondary text (rendered only when the API supplies it; not a badge, not an
  accuracy guarantee). Estimate range and uncertainty preserved.
- **Decorative icons removed at source**: `<Sparkles/>` and `<Zap/>` instances deleted across
  SurplusPredictor, EventManagement, FoodPassportModal, LoginPage, RestaurantPortal,
  ReportSurplus, MatchingView, OperationsMap, IntegrationHub, CircularMarketplace,
  ClusterCascadeView, EsgComplianceModal, ChatbotWidget. Spinner-sparkles in "extract"/"refresh"
  buttons replaced with the honest processing icon (RotateCw). The Zap icon on the cold-room
  *energy* panel is kept — it denotes electricity, not "AI". `⚡` emoji preset chip in Report
  Surplus removed. DOM check: `.lucide-sparkles`/`.lucide-zap` count = 0.
- **Neon ordinary numbers neutralised**: SurplusPredictor "Actual 420", FoodPassportModal
  tracked-meals/ETA/courier-status metrics, ESG metric — all to ink. Semantic exceptions kept:
  temperature thresholds (IoTMonitor), star ratings, rescue-time-remaining countdown.
- **All-caps technical headings → sentence case**: "LOOP B…", "MANUAL PARAMETER TUNING…",
  "SURPLUS BY DISH CATEGORY", "ACTIVE RESCUE DISPATCH…", "COURIER WAYPOINT SEQUENCE",
  "PREDICTED SURPLUS MEALS", Expected/Actual/Prepared labels, insight heading via i18n.
- **"Live Service" gradient-backed pill → quiet dot + "In service" text** (spec §U08).
- **Amber tints**: bot voice strip neutralised; mic-error box kept but on warning tokens;
  BackgroundVideo ambient amber/emerald blobs removed.
- Kept deliberately: FSSAI safe-handling disclaimer, IoT SIMULATED disclosure, priority flags,
  provider attribution, brand logo, functional icons (search/close/expand/upload/location).

Evidence: `design-audit/after/v7-desktop-forecast-clean.png` (after), `v7b-desktop-forecast-final.png`
(final TARGET-style result). `tsc` clean; `next build` ✓ (one OneDrive file-lock transient,
resolved by clean rebuild); server restarted and verified 200.

---

## 12. Rescue-batches table rebuild (2026-09-13, scoped pass — table area only)

Scope honored: shell, sidebar, and other screens untouched; changes confined to `BatchList.tsx`,
the shared `SearchInput` sizing, and an Inter font variable in `app/layout.tsx`.

- **Typography**: Inter loaded via `next/font` and applied to the table/detail (`--font-ui`).
  Browser-verified: `document.fonts.check('14px Inter')` true; table computed font = Inter;
  Manrope still renders headings. 400–600 weights for body/UI.
- **Table geometry**: 54px header, 72px two-line rows, colgroup proportions 32/25/12/18/rest,
  1px separators, no row cards, 120ms background-only hover, keyboard-selectable rows
  (`tabIndex` + Enter/Space) with visible focus ring.
- **Status**: 8px dot + sentence-case text (Matching=gray, Matched=green, In transit=blue,
  Reported=amber, Delivered=green), "Window passed" as quiet secondary text.
- **Action**: "View ›" text affordance per row (selects in the panel); overflow menu (real
  actions with disabled reasons) retained.
- **Detail panel** (Strong hierarchy): ID in accent + overflow menu top-right, food title,
  source, dietary chip, quantity group (label + 30px numeral + unit), status dot row, five-stage
  workflow tracker (Reported → Matching → Matched → In transit → Delivered) from real states,
  factual "Window passed" warning block, primary action contextual per state ("Match receivers" /
  "Dispatch" / "View matching" / "Food passport") with duplicate-secondary guard, passport as
  secondary. Radius 18px, padding 28px, sticky ≤430px wide.
- **Toolbar**: 50px search, 16px radius, 18px leading icon; compact square refresh (spins only
  while the request is in flight); multi-select status filter retained.
- **Grid**: `minmax(0,2fr) / minmax(340px,0.95fr)`, 16px gap; mid widths keep the table full-width
  with the detail below; mobile list preserved.

Verified in browser: `v8-desktop-batchtable.png` (dark), `v8-desktop-batchtable-light.png`
(light) — row/header heights, Inter rendering, search metrics, and the selected-row → detail
workflow all measured in the live DOM. `tsc` clean; `next build` ✓.

---

## 13. Surplus intake rebuild (2026-09-13, final pass)

`ReportSurplus.tsx` recomposed to the intake spec; all handlers, payloads, and API contracts
(`extractSurplus`, `confirmSurplus`, `quickReportSurplus`, `estimateVision`) preserved verbatim.

- **Hierarchy**: Manrope display heading "Describe surplus" (clamp 34–46px, 800, −0.04em) →
  Inter supporting copy → segmented mode control ("Describe surplus" / "Quick form", tablist
  with aria-selected, 44px items, 16px container) → one white intake surface (radius 20px,
  28–32px padding) → writing presets → attachment actions + primary CTA.
- **"LLM + HEURISTIC ENGINE" badge removed** from the UI (i18n key unused by the new render);
  no AI/sparkle/lightning replacement. Presets re-labelled "Writing preset" with compact chips
  (Hindi/Hinglish/English) and a selected tint; the competition phrasing is gone.
- **Textarea**: light workspace background, 16px radius, 190px min-height, accent focus ring,
  real `<label>`, inline validation (empty-submit) that preserves entered text.
- **Voice/photo**: compact 44px secondary buttons; recording shows elapsed time with an explicit
  stop affordance and no blinking; tray-photo shows honest "Checking…" while estimating.
- **Primary CTA**: black pill 50px "Analyse surplus" with directional arrow; indeterminate
  "Analysing…" state — no fabricated percentages.
- **Result**: one composed review group (Food identity → Quantity → Dietary → Pickup → Priority →
  safety callout), inline quantity editing, quiet confidence/language metadata, "Confirm & create
  batch" primary. Legacy "STRUCTURED RESCUE SPECIFICATION (AI VALIDATED)" jargon removed.
- **Functional repair found during verification**: client-side AI extraction was broken — the
  browser called `/api/ai/extract` on the Next origin, but no proxy route existed (backend lives
  on :8001). Added `app/api/ai/extract/route.ts` forwarding to FastAPI. The full workflow
  (preset → analyse → review → confirm) is verified end-to-end in the browser:
  `design-audit/after/v9-desktop-intake-light.png`, `v9b-desktop-intake-result.png`.
- Quick form rebuilt with labeled fields, quiet selects (incl. a real Pickup selector mapped to
  the existing `ready_now` field), black submit pill, sentence-case labels.

---

## 14. Global typography + button system (2026-09-13, final)

Applied across every screen, modal, sidebar, table, form, and card (spec: Manrope headings &
important numerals; Inter for all body/UI):

- **Type roles in `globals.css`**: `.ui-page-title` → Manrope 700, 36px/1.05, −0.04em (H1);
  `.ui-section-title` → Manrope 700, 18px/1.2, −0.02em (H4/card heading); `.ui-card-title` /
  `.ui-card-numeral` → Manrope 700 (card titles and key numerals); `.summary-value` /
  `.ui-stat-value` → Manrope 700 numerals; body → **Inter** 400, 15px/1.5, −0.01em;
  `.ui-page-desc` 15px; `.ui-meta` 12.5px; nav/tabs/buttons → Inter 500–600, 13.5–14px, −0.01em.
- **Button system**: Inter 500, 14px, 40px height, **8px radius** (large CTA 44px/9px, small
  32px/7px); hover = subtle translateY(−1px) + background (160ms); press = scale(.98) 90ms;
  secondary = border-strengthening hover; ghost/tertiary minimal; icon controls 32/36/40px with
  16–18px icons. All pill-shaped buttons swept to the system radius (intake CTA, mode pills,
  detail-panel CTAs, chat FAB trigger, quick-form submit).
- **Verified rendered fonts in-browser (dark, Food Batches)**: card title = Manrope 20px/700;
  quantity numeral = Manrope; metadata/supporting = Inter (#B0B0B7 on dark); buttons = Inter 40px
  8px radius. Overview/Batches/intake screenshots: `design-audit/after/v11-*`, `v12-*`.
- Kept intentionally circular: 40px rail icon buttons (square footprint, circle treatment).
- Search field radius normalized to 16px; segmented tabs to 8px.

`tsc` clean; `next build` ✓; server restarted and serving 200.

---

## 15. Motion, dropdown, and Docker delivery pass (2026-09-13, latest)

**Purposeful motion system** (`globals.css`):
- Progress meters unified as `.aa-meter` / `.aa-meter-fill`: 220ms ease fill transitions,
  semantic success/error states, and a true **indeterminate shuttle** (`data-indeterminate`)
  for unknown-duration work — wired into the route payload meters, the delivery progress rail,
  and tray fullness bars with proper `role="progressbar"` + `aria-valuenow` semantics.
- `.animate-rise` (180ms opacity/4px) for detail reveals; menu exit fade (100ms);
  directional arrow shift (2px/140ms) on CTAs marked `data-directional` (Report surplus,
  View batch, Analyze surplus). Buttons: hover translateY(−1px) + subtle shadow (primary).
  All disabled under `prefers-reduced-motion`.

**Dropdown rebuild**: FilterPopover options now show pink checkmarks for selected values and a
selection summary; ActionMenu retains icons, separators, disabled reasons, keyboard nav
(Arrow/Home/End/Escape), focus return, and viewport-aware positioning. Verified open in browser
(`v13-filter-dropdown-open.png`): 4 status options + Clear/Apply.

**Docker delivery** — daemon is not installed on this machine, so the stack could not be
launched here; artifacts were corrected and statically validated instead:
- `backend/Dockerfile` rewritten: build context = project root (fixes the broken
  `backend.main:app` package path the old compose mount destroyed), SQLite volume at
  `/srv/data`, healthcheck on `/api/analytics`.
- `docker-compose.yml` rewritten: root context for backend, healthcheck-gated frontend
  dependency, restart policies, named volume, deprecated `version:` key removed. YAML validated.
- Backend import path proven: `from backend.main import app` boots the real API
  ("Aapka Aahar — Operations Core API").
- Run: `docker compose up -d --build` → app on :3000, API on :8001 (browser reaches the API via
  `NEXT_PUBLIC_API_URL=http://localhost:8001`; data persists in the `backend-db` volume).

---

## 16. Docker environment setup status (2026-09-13, blocked on machine settings)

- Docker Desktop 4.90 found installed per-user (`%LOCALAPPDATA%\Programs\DockerDesktop`);
  CLI 29.7.2 works. Launched successfully.
- **Blocker**: the Linux engine cannot start — WSL2 reports "virtualization is not enabled on
  this machine". WSL was registered via an elevated `wsl --install --no-distribution`, but the
  Virtual Machine Platform / BIOS virtualization toggle is still off (or needs a restart).
- Required user steps:
  1. Restart the PC (completes the WSL feature enablement).
  2. If Docker Desktop still reports virtualization off, enable **SVM/Intel VT-x** in BIOS/UEFI.
  3. Start Docker Desktop, wait for "Engine running".
  4. In the project root: `docker compose up -d --build` → app :3000, API :8001.
- Backend import path for the container already verified
  (`from backend.main import app` boots the real API).
