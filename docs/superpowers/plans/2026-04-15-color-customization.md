# Color Customization for Dropdown Tags — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Allow users to pick a custom background color for each dropdown option chip inside the Manage Columns panel, with a FigJam-style palette and hex input.

**Architecture:** Add `optionColors?: string[]` as a parallel array on `Column` (same index as `options`). The `chipColor()` function in `code.tsx` checks for a custom color first, then falls back to the existing palette. All mutation logic (add/delete/reorder) keeps `optionColors` in sync inside `ui.html`. The picker renders as an inline panel below the clicked option row.

**Tech Stack:** TypeScript (Figma Widget API), vanilla JS + HTML in the plugin UI (`ui.html`), esbuild via `node build.js`.

---

## File Map

| File | Change |
|------|--------|
| `widget-src/code.tsx` | Add `optionColors` to `Column` interface; add `relativeLuminance`, `textColorFor`; update `chipColor` |
| `widget-src/ui.html` | Add `FIGJAM_PALETTE`, `openPickerKey`, `relativeLuminance`, `textColorForHex`, `togglePicker`, `setOptionColor`, `buildPicker`; update all option mutation functions; update option row rendering; replace `.option-dot` CSS with `.option-swatch` |

---

## Task 1: Update Column interface and chip color logic in code.tsx

**Files:**
- Modify: `widget-src/code.tsx:10-16` (Column interface)
- Modify: `widget-src/code.tsx:66-70` (chipColor function)

- [ ] **Step 1: Add `optionColors` to the Column interface**

In `widget-src/code.tsx`, replace the `Column` interface (lines 10–16):

```typescript
interface Column {
  id: string
  name: string
  type: ColumnType
  options: string[]
  optionColors?: string[]
  width: number
}
```

- [ ] **Step 2: Add `relativeLuminance` and `textColorFor` above `chipColor`**

In `widget-src/code.tsx`, insert these two functions immediately before `function chipColor` (currently at line 66):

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
```

- [ ] **Step 3: Replace `chipColor` to check `optionColors` first**

Replace the existing `chipColor` function (lines 66–70) with:

```typescript
function chipColor(col: Column, val: string) {
  const i = col.options.indexOf(val)
  const custom = i !== -1 ? col.optionColors?.[i] : undefined
  if (custom) return { bg: custom, text: textColorFor(custom) }
  if (CHIP_OVERRIDES[val]) return CHIP_OVERRIDES[val]
  return i === -1 ? CHIP_PALETTE[0] : CHIP_PALETTE[i % CHIP_PALETTE.length]
}
```

- [ ] **Step 4: Verify the build passes**

```bash
cd ~/.config/superpowers/worktrees/status-table-widget/color-customization && npm run build
```

Expected output:
```
  code.js  38.xkb

⚡ Done in <N>ms
```

No TypeScript errors.

- [ ] **Step 5: Commit**

```bash
cd ~/.config/superpowers/worktrees/status-table-widget/color-customization
git add widget-src/code.tsx
git commit -m "feat: add optionColors to Column and update chipColor with luminance-based text color"
```

---

## Task 2: Sync optionColors across all option mutations in ui.html

**Files:**
- Modify: `widget-src/ui.html:355-411` (column and option mutation functions)

- [ ] **Step 1: Update `addColumn` to initialize `optionColors`**

In `widget-src/ui.html`, replace the `addColumn` function (lines 355–365):

```javascript
function addColumn() {
  columns.push({
    id: uid(), name: 'New Column', type: 'text-small', options: [], optionColors: [], width: 160,
  })
  render()
  setTimeout(() => {
    const list = document.getElementById('columns-list')
    list.scrollTop = list.scrollHeight
  }, 50)
}
```

- [ ] **Step 2: Update `addOption` to push an empty color slot**

Replace the `addOption` function (lines 391–396):

```javascript
function addOption(colId) {
  const col = columns.find(c => c.id === colId)
  if (!col) return
  col.options.push('Option ' + (col.options.length + 1))
  col.optionColors = col.optionColors || []
  col.optionColors.push('')
  render()
}
```

- [ ] **Step 3: Update `deleteOption` to splice the color slot**

Replace the `deleteOption` function (lines 398–402):

```javascript
function deleteOption(colId, idx) {
  const col = columns.find(c => c.id === colId)
  if (!col) return
  col.options.splice(idx, 1)
  if (col.optionColors) col.optionColors.splice(idx, 1)
  render()
}
```

- [ ] **Step 4: Update `moveOption` to swap color slots**

Replace the `moveOption` function (lines 404–411):

```javascript
function moveOption(colId, idx, dir) {
  const col = columns.find(c => c.id === colId)
  if (!col) return
  const j = idx + dir
  if (j < 0 || j >= col.options.length) return
  ;[col.options[idx], col.options[j]] = [col.options[j], col.options[idx]]
  if (col.optionColors) {
    while (col.optionColors.length < col.options.length) col.optionColors.push('')
    ;[col.optionColors[idx], col.optionColors[j]] = [col.optionColors[j], col.optionColors[idx]]
  }
  render()
}
```

- [ ] **Step 5: Update `updateColumnField` to reset `optionColors` when type changes away from dropdown**

Replace the `updateColumnField` function (lines 382–388):

```javascript
function updateColumnField(id, field, value) {
  const col = columns.find(c => c.id === id)
  if (!col) return
  col[field] = value
  if (field === 'type' && value !== 'dropdown') {
    col.options = []
    col.optionColors = []
  }
  if (field === 'type') col.width = defaultWidthForType(value)
  render()
}
```

- [ ] **Step 6: Verify the build passes**

```bash
cd ~/.config/superpowers/worktrees/status-table-widget/color-customization && npm run build
```

Expected: build succeeds, no errors.

- [ ] **Step 7: Commit**

```bash
cd ~/.config/superpowers/worktrees/status-table-widget/color-customization
git add widget-src/ui.html
git commit -m "feat: sync optionColors in all option mutation functions"
```

---

## Task 3: Add color picker state, helpers, and constants to ui.html

**Files:**
- Modify: `widget-src/ui.html` — `<script>` block, before `let columns = []`

- [ ] **Step 1: Add `FIGJAM_PALETTE` constant**

In `widget-src/ui.html`, inside the `<script>` block, immediately after the closing `]` of the `CHIP_PALETTE` array (after line 331), add:

```javascript
const FIGJAM_PALETTE = [
  '#FFE566', '#FFB347', '#FF8888', '#FFB3D9', '#C8A8F5',
  '#93C5FD', '#67E8F9', '#86EFAC', '#D9F99D', '#E2E8F0',
]
```

- [ ] **Step 2: Add `openPickerKey` state variable**

Immediately after `let columns = []` (line 333), add:

```javascript
let openPickerKey = null // `${colId}-${oi}` when a picker is open, null otherwise
```

- [ ] **Step 3: Add `relativeLuminance` and `textColorForHex` helpers**

After `openPickerKey`, add:

```javascript
function relativeLuminance(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255
  const toLinear = c => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
}

function textColorForHex(hex) {
  return relativeLuminance(hex) > 0.35 ? '#1E293B' : '#FFFFFF'
}
```

- [ ] **Step 4: Add `togglePicker` and `setOptionColor` functions**

After `textColorForHex`, add:

```javascript
function togglePicker(colId, oi) {
  const key = colId + '-' + oi
  openPickerKey = openPickerKey === key ? null : key
  render()
}

function setOptionColor(colId, oi, hex) {
  const col = columns.find(c => c.id === colId)
  if (!col) return
  col.optionColors = col.optionColors || []
  while (col.optionColors.length <= oi) col.optionColors.push('')
  col.optionColors[oi] = hex
}
```

- [ ] **Step 5: Add `buildPicker` function**

After `setOptionColor`, add:

```javascript
function buildPicker(col, oi, optLabel, currentColor) {
  const wrap = document.createElement('div')
  wrap.style.cssText = 'margin-left:28px;margin-top:4px;'

  const panel = document.createElement('div')
  panel.style.cssText = 'background:white;border:1px solid #e2e8f0;border-radius:7px;padding:10px;box-shadow:0 4px 12px rgba(0,0,0,0.08);display:inline-flex;flex-direction:column;gap:8px;width:fit-content;'

  const paletteLabel = document.createElement('div')
  paletteLabel.style.cssText = 'font-size:11px;font-weight:600;color:#94a3b8;text-transform:uppercase;letter-spacing:0.5px;'
  paletteLabel.textContent = 'Palette'
  panel.appendChild(paletteLabel)

  const grid = document.createElement('div')
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(5,26px);grid-template-rows:repeat(2,26px);gap:5px;'
  FIGJAM_PALETTE.forEach(hex => {
    const btn = document.createElement('button')
    const selected = currentColor === hex
    btn.style.cssText = 'width:26px;height:26px;border-radius:5px;cursor:pointer;padding:0;background:' + hex + ';border:' + (selected ? '2px solid #3b82f6' : '1px solid rgba(0,0,0,0.1)') + ';'
    btn.title = hex
    btn.onclick = () => { setOptionColor(col.id, oi, hex); openPickerKey = null; render() }
    grid.appendChild(btn)
  })
  panel.appendChild(grid)

  const hexLabel = document.createElement('div')
  hexLabel.style.cssText = 'font-size:11px;font-weight:600;color:#94a3b8;text-transform:uppercase;letter-spacing:0.5px;'
  hexLabel.textContent = 'Custom hex'
  panel.appendChild(hexLabel)

  const hexRow = document.createElement('div')
  hexRow.style.cssText = 'display:flex;align-items:center;gap:6px;'

  const previewSwatch = document.createElement('div')
  previewSwatch.style.cssText = 'width:26px;height:26px;border-radius:5px;border:1px solid rgba(0,0,0,0.1);flex-shrink:0;background:' + currentColor + ';'

  const hexInput = document.createElement('input')
  hexInput.style.cssText = 'font-size:12px;font-family:monospace;border:1px solid #e2e8f0;border-radius:4px;padding:4px 8px;width:90px;color:#1e293b;outline:none;'
  hexInput.value = currentColor
  hexInput.placeholder = '#RRGGBB'

  const previewChipLabel = document.createElement('span')
  previewChipLabel.style.cssText = 'font-size:11px;color:#94a3b8;'
  previewChipLabel.textContent = 'Preview:'

  const chipPreview = document.createElement('span')
  chipPreview.style.cssText = 'font-size:11px;font-weight:500;padding:3px 8px;border-radius:4px;background:' + currentColor + ';color:' + textColorForHex(currentColor) + ';'
  chipPreview.textContent = optLabel

  hexInput.addEventListener('input', function () {
    const v = this.value.trim()
    if (/^#[0-9a-fA-F]{6}$/.test(v)) {
      previewSwatch.style.background = v
      chipPreview.style.background = v
      chipPreview.style.color = textColorForHex(v)
    }
  })
  hexInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      const v = this.value.trim()
      if (/^#[0-9a-fA-F]{6}$/.test(v)) {
        setOptionColor(col.id, oi, v)
        openPickerKey = null
        render()
      }
    }
  })
  hexInput.addEventListener('blur', function () {
    const v = this.value.trim()
    if (/^#[0-9a-fA-F]{6}$/.test(v)) {
      setOptionColor(col.id, oi, v)
      openPickerKey = null
      render()
    }
  })

  hexRow.append(previewSwatch, hexInput, previewChipLabel, chipPreview)
  panel.appendChild(hexRow)
  wrap.appendChild(panel)
  return wrap
}
```

- [ ] **Step 6: Verify the build passes**

```bash
cd ~/.config/superpowers/worktrees/status-table-widget/color-customization && npm run build
```

Expected: build succeeds, no errors.

- [ ] **Step 7: Commit**

```bash
cd ~/.config/superpowers/worktrees/status-table-widget/color-customization
git add widget-src/ui.html
git commit -m "feat: add color picker state, helpers, and buildPicker to ui.html"
```

---

## Task 4: Render clickable swatches and inline picker in option rows

**Files:**
- Modify: `widget-src/ui.html` — CSS block and the `col.options.forEach` block inside `render()`

- [ ] **Step 1: Replace `.option-dot` CSS with `.option-swatch`**

In the `<style>` block of `widget-src/ui.html`, find and replace the `.option-dot` rule (lines 167–173):

```css
/* remove this: */
.option-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

/* replace with: */
.option-swatch {
  width: 22px;
  height: 22px;
  border-radius: 5px;
  flex-shrink: 0;
  cursor: pointer;
  padding: 0;
  border-style: solid;
}
.option-swatch:hover {
  outline: 2px solid #3b82f6;
  outline-offset: 1px;
}
```

- [ ] **Step 2: Replace the option row rendering inside `render()`**

In `widget-src/ui.html`, find the `col.options.forEach((opt, oi) => {` block inside `render()` (lines 539–575) and replace it entirely with:

```javascript
col.options.forEach((opt, oi) => {
  const key = col.id + '-' + oi
  const currentColor = (col.optionColors && col.optionColors[oi]) || CHIP_PALETTE[oi % CHIP_PALETTE.length].bg
  const isOpen = openPickerKey === key

  const container = document.createElement('div')

  const row = document.createElement('div')
  row.className = 'option-row'

  const swatch = document.createElement('button')
  swatch.className = 'option-swatch'
  swatch.style.background = currentColor
  swatch.style.borderColor = isOpen ? '#3b82f6' : 'rgba(0,0,0,0.1)'
  swatch.style.borderWidth = isOpen ? '2px' : '1px'
  swatch.title = 'Change color'
  swatch.onclick = () => togglePicker(col.id, oi)

  const optInput = document.createElement('input')
  optInput.className = 'option-input'
  optInput.type = 'text'
  optInput.value = opt
  optInput.placeholder = 'Option label'
  optInput.addEventListener('input', function () { updateOption(col.id, oi, this.value) })
  optInput.addEventListener('change', function () { updateOption(col.id, oi, this.value) })

  const moveUp = document.createElement('button')
  moveUp.className = 'option-move-up'
  moveUp.textContent = '▲'
  moveUp.disabled = oi === 0
  moveUp.onclick = () => moveOption(col.id, oi, -1)

  const moveDown = document.createElement('button')
  moveDown.className = 'option-move-down'
  moveDown.textContent = '▼'
  moveDown.disabled = oi === col.options.length - 1
  moveDown.onclick = () => moveOption(col.id, oi, 1)

  const delOpt = document.createElement('button')
  delOpt.className = 'option-del-btn'
  delOpt.textContent = '×'
  delOpt.onclick = () => deleteOption(col.id, oi)

  row.append(swatch, optInput, moveUp, moveDown, delOpt)
  container.appendChild(row)

  if (isOpen) {
    container.appendChild(buildPicker(col, oi, opt, currentColor))
  }

  optList.appendChild(container)
})
```

- [ ] **Step 3: Verify the build passes**

```bash
cd ~/.config/superpowers/worktrees/status-table-widget/color-customization && npm run build
```

Expected: build succeeds, no errors.

- [ ] **Step 4: Manual test checklist**

Load the widget in Figma Desktop (Plugins → Development → Import plugin from manifest → select `manifest.json` from the worktree). Then:

- [ ] Open the widget and click **Manage Columns**
- [ ] On a dropdown column (e.g. Phase), verify each option row has a colored swatch instead of a small dot
- [ ] Click a swatch — inline picker opens below that row with palette grid and hex input
- [ ] Click another option's swatch — first picker closes, new one opens
- [ ] Click a palette color — swatch updates, picker closes, chip in widget shows new color after Save
- [ ] Type a valid hex in the input (e.g. `#7C3AED`) — preview swatch and chip preview update live
- [ ] Press Enter on valid hex — color applies, picker closes
- [ ] Reorder options (▲/▼) — colors follow their options correctly
- [ ] Delete an option — remaining colors stay correctly aligned
- [ ] Add a new option — gets an empty color slot (falls back to CHIP_PALETTE default)
- [ ] Change a column type away from dropdown and back — optionColors resets, defaults apply
- [ ] Save and verify chips in the widget render with the chosen colors and correct auto-computed text color

- [ ] **Step 5: Commit**

```bash
cd ~/.config/superpowers/worktrees/status-table-widget/color-customization
git add widget-src/ui.html
git commit -m "feat: render clickable color swatches and inline picker in Manage Columns panel"
```
