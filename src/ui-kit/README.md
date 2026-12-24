Design-system kit: tokens, primitives, components, patterns. Owner: docs/design-system.md (layout in 7.1). Features import `@/ui-kit` only.

## IME-safe input (`useImeSafeEnter`)

Enter that confirms an IME candidate (Japanese, Chinese, Korean) must not submit a form or run a command. Never test for Enter yourself: use the hook.

```jsx
import { useImeSafeEnter } from '@/ui-kit';

function Search({ onSubmit }) {
  const ime = useImeSafeEnter((e) => onSubmit(e.currentTarget.value));
  return <input type="search" {...ime} />;
}
```

- Spread the result: it carries `onKeyDown`, `onCompositionStart` and `onCompositionEnd`. Merge with your own handlers if you need both.
- The handler runs for a real Enter only; the hook also clears a stuck composition on blur or unmount, and stops an IME Enter in the capture phase so wrapping components (React Aria Autocomplete) do not act on it. It is skipped while `isComposing`, for `keyCode` 229, between `compositionstart` and `compositionend`, and for the Enter that Safari delivers just after `compositionend` (within 50 ms, `isComposing` already false).
- Shift+Enter is ignored unless `useImeSafeEnter(fn, { allowShift: true })`.
- `isImeEnter(event, endedAt)` is the pure check, for code that cannot use a hook.
- The kit is tree-shaken: importing it costs nothing for code that does not use it, and it stays out of the boot chunk.

The Biome plugin `tools/biome/ime-safe-enter.grit` reports `e.key`, `e.code` (also `NumpadEnter`), `keyCode` or `which` compared with Enter, and `case 'Enter'`, also via `e?.key` outside `src/ui-kit/ime/`. Where Enter is not text entry (for example a button), suppress it on that line with `// biome-ignore lint/plugin: <reason>`. It is syntactic: it only checks members read off event-like names (`e`, `ev`, `event`, `*Event`, `nativeEvent`), so `item.key` is ignored but a destructured `{ key }` or an alias is not followed.

## Components (group 1: primitives)

`Button`, `IconButton`, `Icon`, `Kbd`, `Chip`, `Avatar`, `AvatarStack`, `Stack`, `Skeleton`, `ProgressBar`, `Tooltip` live in `components/<Name>/` and are exported from the barrel. Each has `<Name>.css` (plain CSS, `dq-` classes, full property set, tokens only), stories, and a test with an axe check (`test/axe.js`).

- Each component installs its own stylesheet on first mount through `primitives/use-kit-styles.js` (the `StylesContext` installer from the app), so CSS stays out of the boot chunk and is removed with the last instance. Without an installer (unit tests) it is a no-op; stories wrap in `test/kit-frame.jsx`.
- Visible text and aria labels come from i18n (`common.*`, `a11y.*`) or from already-translated props (`label`, `content`).
- `Icon` ships a small built-in path set (`ICON_NAMES`); the SVG-file generator in `icons/` is not built yet.

## Components (group 2: forms)

`Input`, `Textarea`, `Select`, `Checkbox`, `RadioGroup`, `Switch`, `FormField` (in `components/<Name>/`, exported from the barrel). Wrap one control in `FormField` and it receives the id, `aria-describedby` (hint, error), invalid and required state through `primitives/field-context.js`; the hint and error sit in an always-mounted polite live region. Controls take translated `label`/`options` strings, never keys. `Input` has `onEnter` (IME safe, via `useImeSafeEnter`). `Select` is React Aria (typeahead, layer-root popover). `invalid`, `disabled`, `readOnly` are props; state styling uses `data-*` hooks. Rows meet `--dq-hit-min`; forced-colors rules are included.

## Components (group 3: overlays)

`Popover`, `Menu` (with submenus and `ContextMenu`), `Dialog`, `Drawer` (in `components/<Name>/`, exported from the barrel). All are React Aria and render into the app's layer root through the `PortalProvider` (never `document.body`); React Aria positions them with inline styles, so the CSS has no `position`/`inset`.

- **Esc and outside press** close the top layer only. **Focus** returns to the trigger. `Dialog` and `Drawer` are modal: focus trap, inert background, scroll lock. Initial focus goes to `data-autofocus`, else the first form control, else the dialog itself (never the close button). `Popover` focuses its first focusable element.
- `Dialog`: `title` (translated, required; `hideTitle` for screen readers only), `description`, `size` (`sm|md|lg|xl|fit`), `dismissible` (false removes Esc, outside press and the close button), `alert` (alertdialog), `footer`. Below 40rem it is full screen with the safe-area inset. Not built yet: `confirmClose`, the two-level stack limit (the LayerManager) and native `<dialog>` (spike F26-U46).
- `Drawer`: `side="start|end|bottom"` is logical (flips in RTL), `size` `sm|md|lg`. The bottom sheet has no drag handle or snap points yet.
- `Menu`: `items` are `{ id, label, icon?, shortcut?, danger?, disabled?, checked?, onSelect?, items? }` (`items` nests a submenu, `checked` makes a checkbox item) or `{ separator: true }`; labels are translated by the caller. Typeahead, arrows, Home/End, Enter/Space, Esc (one level), ArrowRight/Left for submenus (mirrored in RTL) come from React Aria. Rows meet `--dq-hit-min`; the focus outline is separate from the selected/hover fill.
- `ContextMenu` opens on right-click, the Menu key and Shift+F10. Not built: long-press, the submenu safe triangle, radio groups, `disabledReason`.
- The close button name is `a11y.overlay.close.aria` (override with `closeLabel`). Motion uses `--dq-dur-*` tokens, which are 0 under reduced motion; forced-colors rules are included.
- Layering and scroll: a Popover or Menu opened inside a Dialog or Drawer renders inside that modal (nested `PortalProvider`), so it stacks above it and stays reachable under React Aria's inert background. `Popover` is non-modal unless `modal` is set (outside press closes it). Dialog and Drawer set `aria-modal="true"` and lock the app scroller (`[data-dq-slot="main"]`, `overflow: hidden`) because React Aria's own lock only targets the host document. Limits: no `.dq-app`-wide lock beyond `main`, and React Aria still sets `overflow: hidden` on the host `<html>` while a modal is open (it is not configurable).

## Components (group 4: lists)

`SimpleTable`, `DataTable`, `VirtualList`, `SortableList`, `TreeView` (in `components/<Name>/`, exported from the barrel). `Board` is a later group.

- `VirtualList`: fixed-height windowed rows (`rowHeight`, default `--dq-row-h` and never below `--dq-hit-min`, re-read on density or text-scale change). One tab stop, real DOM focus on the row (no `aria-activedescendant`); the active row is always mounted, so focus survives scrolling. `role` is `listbox` (`aria-selected`), `list`, or `rowgroup` (inside a grid, `aria-rowindex` from `rowOffset + 1`); rows carry `aria-posinset` and `aria-setsize`. Scroll is passive and coalesced to one rAF, and state changes only at row boundaries. `position` and `transform` on rows are inline, from the virtualiser. `loading` and empty states are built in (`common.list.*`, Skeleton rows of the real height).
- `DataTable`: `role="grid"`, `aria-rowcount` and `aria-rowindex` count the header row. Sortable headers are buttons with `aria-sort` and a chevron (direction is not colour only); click cycles asc, desc, off. Each column ends in a focusable resize separator (`aria-valuenow`, Left/Right 8 px mirrored in RTL, Home resets, `--dq-hit-min` wide, pointer capture for drag). Enter on a row calls `onRowOpen`, Space or click `onSelect`. `autoHeight` fits the rows. Not built: cell-level grid navigation, inline editing, pinned columns, column reorder.
- `SimpleTable`: native `<table>` for short lists; `onRowClick` makes rows focusable (Enter, Space) with `aria-current` on `selectedId`.
- `SortableList`: built on the reorder kit (`@/platform/dnd`): Space lifts, arrows move, Space or Enter drops, Esc cancels, Alt+Arrow moves directly, all announced through `ReorderLiveRegion`. Up and down buttons per row use the same path; a grip handles pointer drag (hit-tested on row midpoints). Not built: virtualised sortable rows.
- `TreeView`: `role="tree"`, `aria-level/posinset/setsize/expanded/selected`, roving focus. Arrows, Home/End, Right and Left (mirrored in RTL), Alt+Right indents under the previous sibling, Alt+Left outdents; a pointer drag onto a row nests. Moves go to `onMove(id, parentId)` and are announced as "Moved X to position n of m" (the kit's `dnd` message, which does not name the new parent yet).
- New strings: `common.list.*`, `common.table.*`, `common.tree.*` (with `_context` notes). New contrast pairs: `focus-ring` and `accent-solid` on `bg-selected`.

### Group 4: updates and Deferred

- `VirtualList` tracks the active row by `rowKey` (when given), so inserts, removals and sorts keep the tab stop and DOM focus on the same entity, and the active row stays mounted. Without `rowKey` it falls back to the index.
- `DataTable` header: sort buttons and resize handles share one tab stop (roving). On a sort button Left/Right (writing direction), Up/Down move between controls; on a handle Up/Down move; Home/End jump to the first/last control (Home on a handle resets its width). Sort buttons are at least `--dq-hit-min` wide.
- `TreeView` has Indent and Outdent buttons per row (same move and announcement as Alt+Right/Left), the single-pointer alternative to dragging (WCAG 2.5.7); the tree index is built once per `nodes` array, so no repeated full scans.
- `SortableList` measures row midpoints once per drag and auto-scrolls the nearest scrollable ancestor in a 48 px edge band.
- **Deferred, `DataTable`:** cell-level grid navigation (arrows across cells, `F2`, `Mod+Home/End`) and inline editing; the body keeps one row-level tab stop. Pinned columns and column reorder.
- **Deferred, `TreeView`:** virtualisation for trees over 100 visible rows (needs a flat `VirtualList` with `role="tree"` rows and key-based focus; the model already yields a flat row list). Pointer-drag hit-testing still reads row rects per move.
- **Deferred, `SortableList`:** virtualised rows (pinned dragged item) and Board-style cross-container moves.
