# Aapka Aahar — Human-Crafted Design System Specification
> High-Utility GovTech & Humanitarian Logistics Design System.
> Inspired by Stripe, Linear, Vercel, and Apple Human Interface Guidelines.
> **Anti-AI-Slop Principle**: No faux-cyberpunk glowing borders, no radioactive neon cyan, no CRT scanlines, and no monospace text for natural language.

---

## 1. Design Philosophy & Tone
- **Human, Trustworthy & Authoritative**: Built for real-world humanitarian logistics, banquet hall managers, municipal disaster officers, and NGO volunteers.
- **Clarity Over Gimmicks**: Every pixel serves a purpose. Information is prioritized by urgency, distance, and food safety, without visual noise.
- **Calm, High-Contrast Palette**: Soft neutral surfaces, crisp 1px borders, subtle ambient lighting, and purposeful functional color.

---

## 2. Color System & Design Tokens

### Neutrals & Surfaces
- **Light Mode Canvas**: `#F8FAFC` (`slate-50`)
- **Light Mode Surface / Cards**: `#FFFFFF` with `border-slate-200/80` and `shadow-xs`
- **Dark Mode Canvas**: `#0B0F19` (Deep Slate Charcoal, avoiding pitch-black obsidian)
- **Dark Mode Surface / Cards**: `#111827` (`slate-900`) with `border-slate-800/80`
- **Hover States**: `bg-slate-100` (Light) / `bg-slate-800/60` (Dark)

### Functional Brand Colors
- **Primary Brand**: `#2563EB` (Royal Blue / Blue 600) — Represents reliability, institutional trust, and digital public infrastructure.
- **Success & Verified**: `#10B981` (Emerald 500) — For verified shelters, safe temperature compliance, and completed rescues.
- **Urgent Surplus**: `#E11D48` (Rose 600) — For urgent expiring food batches and active banquet surplus.
- **Warning & In-Transit**: `#D97706` (Amber 600) — For time-critical countdowns (<45m) and secondary market reallocation.
- **Info & Active Couriers**: `#0284C7` (Sky 600) — For active courier navigation and dispatch routes.

### Elevation & Shadows
- Avoid artificial neon box shadows (`shadow-[0_0_15px_rgba(...)]`).
- Use standard, natural physical shadows:
  - `shadow-xs`: `0 1px 2px 0 rgba(0, 0, 0, 0.05)`
  - `shadow-sm`: `0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)`
  - `shadow-md`: `0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)`
  - `shadow-xl`: `0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)`

---

## 3. Typography & Hierarchy
- **Primary Sans**: `Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
  - Body text: `text-sm text-slate-600 dark:text-slate-300 font-normal leading-relaxed`
  - Subtitles / metadata: `text-xs text-slate-500 dark:text-slate-400 font-medium`
  - Headings: `font-semibold text-slate-900 dark:text-white tracking-tight`
- **Monospace Font**: Reserved **EXCLUSIVELY** for system identifiers and raw numbers:
  - Tracking IDs: `AA-2026-UK01`, `FP-AA-2026-00081`
  - Coordinates & telemetry: `29.2240°N, 79.5280°E`
  - DO NOT use monospace font for titles, button text, city names, or descriptive copy.

---

## 4. Google Maps & Operations Center Guidelines
- **Real Google Maps**:
  - Embedded in a clean, framed card with an Apple/Linear-style toolbar.
  - Layer switchers styled as a segmented control: `Roadmap`, `Satellite`, `Terrain`, `Live Navigation`.
  - Filter pills with soft pastel backgrounds in light mode and subtle deep backgrounds in dark mode.
  - Direct "Open in Google Maps" action button with standard external icon.
- **Rescue Mission Card**:
  - Real-world metadata layout: Donor venue name, physical street address, food item, portion count, allocated shelters, and live volunteer ETA.
  - Instant Google Maps navigation button for field drivers.

---

## 5. Strict Bilingual Consistency
- All copy, button labels, statuses, and tooltips must switch seamlessly between **100% English** and **100% Hindi**.
- Never mix Hindi and English within the same component block.
