# X-Ray KG — Design System & Craft Specification (`Elevated Precision Atlas`)

> Single source of truth for visual tokens, typography, component grammar, data visualization, motion, and review gates. Synthesizes best practices from `impeccable`, `emilkowalski/skills`, `no-slop-ui`, `no-slop-design`, `taste-skill` (`workspace` / `data-picture` / `taste-copywriting`), and `hallmark` (`data-viz` / `redesign`).

---

## 1. Visual Identity: Elevated Precision Atlas

- **Aesthetic Reference:** Connected Papers' calm editorial clarity × Edward Tufte's data-ink discipline × Linear's crisp operational instrument craft.
- **Posture:** `Restrained` (`Operate` + `Read`). The tool disappears into the physics and structure of the knowledge graph.
- **Core Rule:** Calm warm archival neutrals do 90% of the work. Color encodes **semantic meaning only** (depth strata, active path, spine choke-points, pass/fail physical invariants)—never decorative pill walls or full-saturation chrome.

---

## 2. Verified Color Tokens (WCAG 2.2 AA/AAA + APCA Lc ≥ 75)

All colors live in `:root` in [`web/src/index.css`](web/src/index.css). **Zero raw hex literals outside `:root`** (canvas drawing helpers read from a single synchronized palette module).

### Surfaces (Warm Archival Paper)
- `--bg-ground: #f3f1eb` — application ground
- `--bg-canvas: #f8f6f1` — Schematic drawing table (subtle drafting dot grid)
- `--bg-pane: #f7f5f0` — docked Inspector & Sitemap panels
- `--bg-surface: #ffffff` — elevated cards, top bar, inputs, modals, active tabs
- `--bg-recessed: #ece9e0` — recessed wells (segmented tracks, code headers)
- `--bg-hover: #e7e4da` — quiet neutral row hover
- `--bg-selected: #e6f1f2` — calm teal-tinted active selection

### Ink (Warm Charcoal Slate — Verified Contrast)
- `--ink-primary: #14191e` — primary headings, node titles, values (16.2:1 on paper, APCA +98.6)
- `--ink-secondary: #3f4a56` — body prose, secondary labels (8.3:1 on paper, APCA +84.8)
- `--ink-muted: #505b67` — metadata, column headers, hints (6.35:1 on paper, APCA +78.0)
- `--ink-faint: #5c6774` — line numbers, quiet counts on white (5.76:1 on white, APCA +78.8)

### Borders & Elevation (Declare Elevation Once)
- `--border-subtle: #e3dfd5` — structural seams, dividers, docked cards
- `--border-default: #d3cec2` — interactive controls at rest
- `--border-strong: #bab4a6` — hover borders, sticky table headers
- **Elevation rule:** Docked panes, inspector blocks, and schematic cards at rest use crisp `1px` hairlines with **no heavy drop shadow** (and **never** a thick colored left stripe on a rounded box). Layered shadows + translucent rim (`0 0 0 1px rgba(20, 25, 30, 0.08)`) belong strictly to floating overlays (`NodeContextMenu`, `HologramModal`, `SitemapModal`, `Toast`, canvas HUD).
- **No decorative `backdrop-filter` glassmorphism** over flat paper UI—solid warm-paper surfaces render crisper and keep 60fps Canvas/SVG smooth.

### Semantic Accents (Harmonized, Desaturated, High-Contrast)
- **Atlas Teal (Brand, Primary CTA, Focus, `L0` Horizon):**
  - `--atlas: #0d5a64` | `--atlas-hover: #09464e` | `--atlas-soft: #e6f1f2` | `--atlas-ink: #0b4e57`
- **Depth Strata Ramp (`L0 → L4`, Connected Papers Teal-Slate):**
  - `--depth-0: #0d5a64` · `--depth-1: #1d7580` · `--depth-2: #3d8f96` · `--depth-3: #6ca7aa` · `--depth-4: #9bc0bf` · `--depth-unreached: #aeb7c0`
- **Editorial Indigo-Ink (Layer 3 Critical Path & Hologram Studio — restrained, never neon):**
  - `--critical: #3f38b8` | `--critical-deep: #352ea3` | `--critical-soft: #eef0fb` | `--critical-border: #c5c8ef`
- **Botanical Pine Emerald (Sub-Circuits, Tethers, Passing Invariant):**
  - `--signal: #157a47` | `--signal-deep: #0e5a34` | `--signal-soft: #e7f4ed` | `--signal-border: #b6dec9`
- **Burnished Ochre (Dominator Spine, Rusty Review):**
  - `--dominator: #80400a` | `--dominator-accent: #b35f14` | `--dominator-soft: #faefe3` | `--dominator-border: #e5c7a7`
- **Archival Vermilion (Spill / Failure Invariant / Feedback Loop):**
  - `--crimson: #992323` | `--crimson-accent: #c43636` | `--crimson-soft: #fbeaea` | `--crimson-border: #e8bcbc`

---

## 3. Typography & Spacing

- **Fonts:**
  - `--font-sans: 'IBM Plex Sans', -apple-system, BlinkMacSystemFont, sans-serif` — **ALL human-readable concept names** (Schematic cards, Sitemap tree rows, Catalog titles, Inspector prose, buttons, labels). Never use monospace as a "technical costume" for English titles.
  - `--font-mono: 'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace` — strictly for data, strata (`L0`–`L4`), numbers, equations, file paths, `<kbd>` keys, and XML/JSON.
- **Fixed Scale (Operate Mode):** Tight fixed steps (`11px`, `12px`, `13px`, `14px`, `16px`, `18px`), no fluid `clamp()`. Inspector rendered note prose runs at `13.5px / 1.62` with comfortable reading measure (`max-width: 65ch`).
- **Tabular Numerals:** `font-variant-numeric: tabular-nums` is mandatory on every metric, badge counter, table number, step index, and live Hologram readout.
- **Spacing Grid:** Strict 4px base (`4 / 8 / 12 / 16 / 20 / 24px`). More space above headings than below them.
- **Browser Surfaces:** Themed `::selection`, `caret-color`, `:focus-visible` (`2px solid var(--atlas)` with `2px` offset), `text-underline-offset: 2px`, and custom-styled range sliders & checkboxes.

---

## 4. Iconography & Component Grammar

- **No AI Sparkle Cliché (`✨` / `Sparkles`):** Use domain-authentic Lucide scientific/geometric icons at uniform stroke weight (`Orbit` for Intuition Holograms, `Compass` for Critical Path, `Workflow` / `Table2` / `Code2` / `GitBranch` / `Share2` for structural controls).
- **Quiet Color Discipline:** Inactive states stay neutral charcoal on paper. In the Sitemap and Inspector Study Order, step indices use quiet subtle badges rather than 18 screaming solid accent circles; high-saturation fills are reserved for the **active path chip**, **primary CTA**, and **currently selected target**.
- **Single Button & Input Vocabulary:** Uniform `32px` TopBar controls (`border-radius: 6px`), crisp `26px` compact subbar chips (`border-radius: 6px`, not oversized pill bubbles everywhere), and zero dashed borders on idle toolbar controls.
- **Zero Code-Analyzer Leak:** Catalog, Sitemap, and Inspector use Knowledge Graph terminology (`Concepts`, `Sections`, `Layers`, `Prereqs`, `Unlocks`, `Paths`, `Spine`), and concept notes render clean formatted Markdown by default with an instant `Formatted | Raw` toggle.

---

## 5. Data Visualization & Hologram Lab Craft

- **Direct visual hierarchy:** One emphasized signal trace (`2.5px` accent) over quiet neutral reference geometry (`1px` warm hairline grids).
- **Text never wears data color** where neutral ink + swatch communicates cleaner; every live metric uses `tabular-nums` so numbers never jitter at 60fps.
- **Zero unstyled browser controls:** Precision custom sliders & checkboxes styled from the archival palette; active presets and duty-cycle toggles always show unmistakable selected state.
- **Label collision freedom:** Canvas annotations stay clear of geometry boundaries at all aspect ratios.

---

## 6. Motion, Accessibility & Layout Stability (Emil Kowalski Craft Bar)

- **Tokens:**
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`
  - `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`
- **Frequency Gate:**
  - Keyboard shortcuts (`T`, `D`, `Esc`) & rapid graph/tree clicks → **instant (0ms)** or ultra-fast state swap.
  - Hover & row selection → `120ms ease` on explicit properties (`background-color`, `border-color`, `color`). **Never `transition: all`.**
  - Occasional overlays (`NodeContextMenu`, `HologramModal`, `SitemapModal`, `Toast`) → `160–220ms var(--ease-out)` on `transform` (`scale(0.97) → 1`) + `opacity` (`0 → 1`); cursor-anchored `transform-origin` on `NodeContextMenu`.
  - Tactile button press → `transform: scale(0.97)` on `:active` (`100ms var(--ease-out)`).
- **Pointer & Reduced Motion Gating:** Hover lifts gated with `@media (hover: hover) and (pointer: fine)`; `@media (prefers-reduced-motion: reduce)` disables transform motion and softens animations to opacity-only.
- **No Infinite Edge Marquee Distraction:** Active path traces use crisp, authoritative vector lines with optional subtle flow cue disabled under `prefers-reduced-motion`.
- **Zero Layout Shift:** `tabular-nums` on dynamic readouts, stable button widths, `min-width: 0` + `flex-shrink: 0` on all flex rows/icons/badges, and `overflow-wrap: break-word` (never mid-word `break-all`).

---

## 7. Automated Verification & Taste Review Gate

Before shipping any UI edit:
1. `python3 scripts/ux/slop_lint.py web/src` — target **Grade A** (zero High/Med mechanical tells).
2. `python3 scripts/ux/contrast.py <fg> <bg>` — verify any newly introduced color pairs clear WCAG AA (`≥ 4.5:1`) and APCA (`Lc ≥ 75` for body).
3. `cd web && npm run build` and `PYTHONPATH=python/src python3 -m unittest discover -s python/tests -v`.
4. Visual inspection in a real browser at `1440×900` (and narrow breakpoint) across: Schematic, Catalog, Drilled Scope, Right-Click Menu, XML Modal, all 3 Hologram Labs, and Minimized Hologram Bookmark state.
5. Check cross-view state continuity (`Schematic ↔ Catalog` preserves selected concept & active path) and worst-case long-title handling.

---

## 8. Learned Taste Log

*Append dated human design preferences here via `.agents/skills/learn-taste` whenever feedback refines a component or visual rule.*

- **2026-12-26:** Selected **Option A (`Elevated Precision Atlas`)** — retain warm archival paper + Connected Papers teal identity, tame electric violet overload into restrained Editorial Indigo-Ink, remove AI sparkle icons (`✨`) and boxed-in chrome fatigue, switch concept names from monospace to `IBM Plex Sans`, and bundle `.agents/skills/` + `scripts/ux/` for copy-forward reuse across future repos.
