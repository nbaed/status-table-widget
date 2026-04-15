# Color Customization for Dropdown Tags

**Date:** 2026-04-15
**Branch:** color-customization
**Status:** Approved

## Overview

Allow users to choose a custom background color for each dropdown option's chip/tag, instead of relying solely on the automatically assigned palette colors. Colors are picked inside the existing Manage Columns panel.

---

## Data Model

Add an optional parallel array `optionColors` to the `Column` interface in `code.tsx`:

```typescript
interface Column {
  id: string
  name: string
  type: ColumnType
  options: string[]
  optionColors?: string[]  // hex bg color per option, same index; empty string = use palette default
  width: number
}
```

- Index `i` in `optionColors` corresponds to index `i` in `options`.
- An empty string or missing slot falls back to the existing `CHIP_PALETTE` behavior.
- Fully backward compatible — existing widgets with no `optionColors` field load without change.

---

## Color Logic (`code.tsx`)

Replace the existing `chipColor()` function with one that:
1. Checks for a custom color in `optionColors` first.
2. Falls back to `CHIP_OVERRIDES`, then `CHIP_PALETTE`.
3. Auto-computes text color from background luminance (dark text on light bg, light text on dark bg).

```typescript
function relativeLuminance(hex: string): number {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255
  const toLinear = (c: number) => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
}

function textColorFor(bg: string): string {
  return relativeLuminance(bg) > 0.35 ? '#1E293B' : '#FFFFFF'
}

function chipColor(col: Column, val: string) {
  const i = col.options.indexOf(val)
  const custom = i !== -1 ? col.optionColors?.[i] : undefined
  if (custom) return { bg: custom, text: textColorFor(custom) }
  if (CHIP_OVERRIDES[val]) return CHIP_OVERRIDES[val]
  return i === -1 ? CHIP_PALETTE[0] : CHIP_PALETTE[i % CHIP_PALETTE.length]
}
```

No changes to chip rendering — the call site already uses `{ bg, text }`.

---

## Manage Columns UI (`ui.html`)

### Option row changes

Each option row in a dropdown column's options section gets its colored dot upgraded to a **clickable color swatch** (22×22px rounded square, filled with the current color):

- Clicking a swatch opens an **inline picker panel** below that row.
- Clicking another swatch closes the open picker and opens the new one.
- Only one picker open at a time.

### Inline picker panel

Appears below the clicked option row, indented to align under the swatch column. Contains:

1. **Palette grid** — 10 FigJam-style preset colors in a fixed 5×2 grid with equal 5px gaps:
   - Yellow `#FFE566`, Orange `#FFB347`, Red `#FF8888`, Pink `#FFB3D9`, Purple `#C8A8F5`
   - Blue `#93C5FD`, Cyan `#67E8F9`, Green `#86EFAC`, Lime `#D9F99D`, Gray `#E2E8F0`
   - Selected swatch gets a 2px blue border (`#3B82F6`).
   - Clicking a palette swatch applies it immediately and closes the picker.

2. **Custom hex input** — a small color preview swatch + `<input>` for a 6-digit hex value:
   - Updates the preview chip live as the user types.
   - Applies on Enter or blur (if the hex is valid).
   - Preview chip shows the option label with auto-computed text color.

### Data sync

All mutations to `optionColors` happen in the Manage Columns panel alongside mutations to `options`:
- **Add option:** push `''` to `optionColors` (uses palette default).
- **Delete option at index `i`:** splice `optionColors` at `i`.
- **Reorder option `i` ↔ `j`:** swap `optionColors[i]` and `optionColors[j]`.
- **Set color:** set `optionColors[i]` to the chosen hex string.

`optionColors` is saved alongside `columns` in the existing `save` message to the widget.

---

## Widget Rendering (`code.tsx`)

No changes beyond the updated `chipColor()` function. The rendering path is:

```
useSyncedState('columns') → chipColor(col, val) → { bg, text } → AutoLayout fill + Text fill
```

---

## Out of Scope

- Per-row color overrides (color is per option value, not per cell).
- Resetting a custom color back to the palette default (picking a palette swatch replaces it).
- Text color selection (always auto-computed from background luminance).
