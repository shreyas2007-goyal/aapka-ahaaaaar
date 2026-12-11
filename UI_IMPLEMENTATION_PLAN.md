# UI Implementation Plan — Aapka Aahar (status: 2026-09-12)

## Done and browser-verified
| Step | Status | Evidence |
|---|---|---|
| 1. Tokens & typography per DESIGN_BRIEF §4 (`globals.css`, `layout.tsx`, `tailwind.config.ts`) | ✅ | Light workspace renders; Inter loads (verified in-browser); dark mode preserved |
| 2. Shared primitives (`components/ui.tsx`: PageHeader, Badge, SummaryStrip, EmptyState, DetailList, SearchInput, FilterPopover, ActionMenu) | ✅ | Used by BatchList, AnalyticsDashboard, MatchingView |
| 3. Shell rebuild (56px header, icon sidebar 224px with drawer, single region control, real logout) | ✅ | Screenshots `design-audit/after/`; login gate reached via logout |
| 4. Food Batches recomposition (summary strip, search + status filters, 5-col table, row action menus, detail region, mobile list) | ✅ | `after/desktop-*.png`, `after/mobile-*.png` |
| 5. AnalyticsDashboard rebuild (marketing block + fabricated metrics removed, real data, audit table) | ✅ | Verified in browser |
| 6. Button system sweep (all black primary buttons → shared blue; inverted banner removed) | ✅ | 12+ components; grep count of black buttons = 0 |
| 7. MatchingView header + summary bar (mono removed, tokens applied) | ✅ | Verified in browser |
| 8. Delivery tracker redesign (ZomatoDeliveryMap + passport delivery view: ETA header, progress rail, rider bar with Call/Navigate, light stepper) | ✅ | `after/desktop-delivery-tracker.png`, `after/mobile-delivery-tracker.png` |
| 9. Data-honesty fixes (IN_TRANSIT enum humanized, safety enum humanized, "Window passed"/"Not recorded" instead of fake countdowns) | ✅ | Visible in Food Batches table + detail |
| 10. tsc clean + production build + server restart each pass | ✅ | `next build` ✓ Compiled successfully |

## Next passes (in order)
1. Recompose remaining secondary screens (SurplusPredictor, ClusterCascadeView, RestaurantPortal,
   IoTMonitor, ReportSurplus, LoginPage) onto PageHeader/forms system; strip residual
   `font-mono`/uppercase prose.
2. OperationsMap: remove the in-card region switcher (duplicate of header control), calm the
   right-rail box-in-box stack into a definition list.
3. Floating widgets: single consolidated launcher stack; exclusion zone above tables on mobile.
4. Keyboard-only audit of every primary flow (menus, filters, dialogs) and enlarged-text (200%)
   pass; Hindi workflow screenshots for each rebuilt screen.
5. Backend (out of UI scope, documented): recompute live `seconds_remaining` for batches.

## Verification log (2026-09-12, all at http://localhost:3000)
- Login gate: logout returns to role picker; 1-click admin login works.
- Food Batches: search filters rows, Status filter popover applies/clears, Export CSV downloads,
  View selects row → detail region updates, action menus open above the last row, disabled
  actions show reasons (e.g. "Already dispatched").
- Theme toggle: light ↔ dark verified live (tokens recompute; preference persists).
- Delivery tracker: Simulate Movement advances waypoints; Call opens `tel:`; Navigate opens
  Google Maps directions with live rider coordinates.
- Mobile 390×844: header compact, batches list readable, delivery view stacks correctly.
