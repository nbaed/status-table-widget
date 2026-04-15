# Status Table Widget — Project Context

## What This Is
A Figma/FigJam widget that provides a customizable status table for tracking design work. Published to Figma Community as **"Status Table"** (ID: `1625622168322317389`).

**Repo:** https://github.com/nbaed/status-table-widget

## File Structure

```
status-table-widget/
├── widget-src/
│   ├── code.tsx        ← Main widget source (TypeScript + Figma Widget JSX)
│   └── ui.html         ← Manage Columns modal (HTML/CSS/JS panel)
├── build.js            ← esbuild config (inlines ui.html, custom JSX factory)
├── code.js             ← Compiled output (~38KB) — what Figma loads
├── manifest.json       ← Figma widget manifest
├── package.json        ← Dependencies: esbuild, typescript, @figma/widget-typings
├── tsconfig.json       ← TypeScript config
└── preview/index.html  ← Local preview (limited — widget runs in Figma)
```

## Build & Deploy

```bash
# Build (compiles code.tsx → code.js, inlines ui.html)
node build.js

# Watch mode
node build.js --watch

# Install deps (after fresh clone)
npm install
```

**To import in Figma:** Main Menu → Widgets → Development → Import widget from manifest → select `manifest.json`

**To reload after changes:** Right-click widget → "Reload widget", or remove and re-add it.

## Architecture

### Widget (code.tsx)
- Uses Figma Widget API: `figma.widget.h` as JSX factory
- Components: `AutoLayout`, `Text`, `Input`, `SVG` from `figma.widget`
- State: `useSyncedState` for `columns`, `rows`, `title`
- Column types: `'text' | 'dropdown' | 'checkbox'` (single `ColumnType` union)
- Dropdowns cycle through options on click
- Chip colors: 8-color palette by option index, with `CHIP_OVERRIDES` map for named overrides (e.g., "Critical" → orange)
- SVG icons for settings gear, arrow up/down, close/delete (inline SVG strings)
- Rows have no fixed height — they expand dynamically via padding

### Manage Columns Modal (ui.html)
- Rendered via `figma.showUI(__html__)` — the HTML is inlined at build time by esbuild's `define`
- Communicates with widget via `postMessage` (`init`, `save`, `cancel`)
- Uses `addEventListener('input'/'change')` for inputs (not property-style — required for Figma's iframe)
- Cards use `flex-shrink: 0` to prevent collapsing in scrollable flex container

### Build (build.js)
- esbuild with `jsxFactory: 'figma.widget.h'`, `jsxFragment: 'figma.widget.Fragment'`
- `define: { __html__: JSON.stringify(uiHtml) }` injects the UI HTML
- Output at root `code.js` (not in a subdirectory — Figma Desktop requires root-level main)

## Default Columns
| Column      | Type     | Options                                                    | Width |
|-------------|----------|------------------------------------------------------------|-------|
| Epic        | text     | —                                                          | 160   |
| Item        | text     | —                                                          | 160   |
| Description | text     | —                                                          | 380   |
| Phase       | dropdown | Beta, Version 1, Version 2                                 | 110   |
| Priority    | dropdown | Critical, High, Medium, Low                                | 110   |
| Status      | dropdown | Not Started, In Concept, In Progress, In Review, Complete  | 130   |

## Key Patterns & Gotchas

1. **manifest.json must have `"containsWidget": true`** — without it Figma shows a type error
2. **`"main"` must point to root-level `code.js`** — Figma Desktop dev mode can't resolve subdirectory paths
3. **Use `addEventListener` in ui.html**, not `oninput` property — Figma's iframe doesn't reliably fire property-style handlers
4. **`flex-shrink: 0` on scrollable cards** — without it, cards with less content collapse to near-zero height
5. **Dynamic row heights** — no fixed `height` on cell AutoLayouts, just `padding`; rows hug contents
6. **Placeholder color** — text inputs use `#94A3B8` (visible but secondary feel)
7. **"Select..." on dropdowns** — uses `#64748B` fill with italic
8. **Chip override system** — `CHIP_OVERRIDES` record maps specific option text (e.g., "Critical") to specific colors, checked before the index-based palette

## Style Tokens (in code.tsx)
```
C_DARK   = '#1E293B'   (dark text, title bar bg)
C_MID    = '#334155'   (column header bg, manage button bg)
C_BORDER = '#E2E8F0'   (borders)
C_MUTED  = '#94A3B8'   (secondary text, row numbers)
C_WHITE  = '#FFFFFF'
C_OFF    = '#F8FAFC'   (alternating row bg)
C_BLUE   = '#3B82F6'   (accent, add row, checkboxes)
```
