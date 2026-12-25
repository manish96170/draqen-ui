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

`SimpleTable`, `DataTable`, `VirtualList`, `SortableList`, `TreeView` (in `components/<Name>/`, exported from the barrel). `Board` is group 8.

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

## Components (group 5: feedback)

`Banner`, `EmptyState`, `Toast` (`ToastProvider`, `useToast`), `StatusScreen`, `SearchBar`, `SplitPane` (in `components/<Name>/`, exported from the barrel). `SyncStatus` is a later group.

- `Banner`: `tone` `neutral|info|success|warning|danger`; only `danger` is `role="alert"` (design-system 5.31), the rest `role="status"` (`role` overrides, e.g. a blocking warning). Icon and text carry the meaning, the 3 px logical edge is secondary. `actions` node, optional `onDismiss` (close button named by `a11y.banner.dismiss.aria`).
- `EmptyState`: no live role by default (an empty list is not news); `tone="error"` is `role="alert"`, `tone="locked"` is `role="status"`. `compact`, `as` (heading level), `code` (request id), `action` node.
- `Toast`: `ToastProvider` once, inside the i18n provider; `useToast().push({ id?, title, body?, kind?, undo?, action?, durationMs? })` returns the id (same `id` updates in place), `dismiss(id)`, `undoLast()`. The region renders in the layer root through the `PortalProvider`, is a named `region` and holds two always-mounted groups, `role="status"` (polite kinds) and `role="alert"` (`kind="error"`); toasts and the region have no `aria-live` of their own, so each is announced once. Default 5 s; with Undo or an action at least 8 s; errors never time out. The timers pause while the pointer is over the region, focus is inside it or the page is hidden, and resume with the time left (at least 2 s). Max three non-error toasts visible (the rest queue, none dropped); errors always show (newest three), so persistent errors never block later toasts. `undoLast()` takes the newest undo including queued ones. An update with the same `id` restarts the timer with the new kind/action rules; explicit ids advance the generated sequence. Dismiss and `undoLast` restore focus when it was inside the region. Focus is never stolen by a new toast; after a toast button is used, focus returns to where it was before. The region is `data-react-aria-top-layer`, so it stays reachable above a modal. Motion is opacity only under reduced motion.
- `undoLast()` is the hook for Mod+Z; it is not bound here. The kit does not import `@/platform/keymap` (no cross-feature imports): the app binds `useShortcut('app.undo', () => toast.undoLast())` once the undo action exists in the keymap. The toast shows an Undo button, not a Kbd hint, until then.
- `StatusScreen`: `kind` `forbidden|not_found|banned|maintenance` gives the translated title, text, icon and code (`common.status.*`); every part can be overridden. Store-free, an `h1` in a `section`; the page owns `main` and focus. `actions`, `meta`.
- `SearchBar`: combobox with `@field` suggestions (arrows, Enter, Tab, Esc, click), chips with their own remove buttons (Backspace in an empty input removes the last), IME-safe Enter through `useImeSafeEnter` (a candidate-confirming Enter neither picks nor submits). The list is in the flow below the box, not a popover.
- `SplitPane`: main and side (`aside`, named `common.split.side.label`); stacks when its own container is under 40rem (container query, so it follows the pane, not the window).
- New strings: `common.status.*`, `common.toast.undo.label`, `common.search.*`, `common.split.side.label`, `a11y.banner.dismiss.aria`, `a11y.toast.*`, `a11y.search.suggestions.aria` (with `_context`). New contrast pair: `text-secondary` on `bg-raised`, `danger-subtle`, `warning-subtle`.

### Group 5: Deferred

- **`Toast`:** the Mod+Z binding and a `Kbd` hint (needs an `app.undo` keymap action); sync with the `Announcer` (the live groups announce for now); `persistent` and `progress`, `requestId` copy button, stack collapse and FLIP reflow, bottom-end placement in RTL is logical (start side) but the spec's "older toasts scale" stack is not drawn; a toast of `kind="error"` arriving while another is queued past three waits.
- **`Banner`:** `persistKey` (dismissal saved in prefs), enter animation, `placement`.
- **`SplitPane`:** a draggable divider. The mock has none (fixed `sideWidth`), so there is no keyboard resize to build; add a `separator` with arrow keys if a feature needs it. The side pane is no longer sticky (component CSS cannot position).
- **`SearchBar`:** the list is not a popover; match highlighting; a `disabledReason`. Only `@` starts a suggestion, as in the mock.
- **`EmptyState`:** illustration variant, 150 ms delayed fade-in. `StatusScreen`: illustration.
- **WCAG 2.2.1 decision (`Toast`):** the spec defines no timing preference or extend control; it requires pause on hover and focus and that actionable errors persist (design-system 5.13, a11y checklist). Implemented as that: errors persist, undo/action toasts last at least 8 s and pause on hover, focus and hidden page, and `durationMs: 0` keeps any toast until dismissed. A user-level "keep toasts open" pref is deferred until the prefs model has one.

## Components (group 6: issue-domain glyphs and rows)

`StatusIcon` (`STATUS_CATEGORIES`), `PriorityIcon`, `SlaCountdown`, `SecurityLevelChip`, `ProgressRing`, `StatTile`, `PropertyRow`, `MiniRow`, `FilterChips`. All store-free: they take already-resolved labels or catalogue keys, never a workflow or a term table.

- `StatusIcon`: `category` `triage|backlog|unstarted|started|completed|canceled` (the F06 enum); the shape is the category (dashed ring, dashed ring plus dot, empty ring, pie, disc with check, disc with x; the mark is cut out of the disc with a mask so it holds in forced colours). `progress` 0..1 fills the `started` pie. `role="img"` named by `label` (the workflow status name) or the catalogue category name (`common.glyph.status_*`); `decorative` hides it when the name is printed beside it. `color` overrides `--dq-status-<category>` through `currentColor`.
- `PriorityIcon`: `level` 0 none (three dashes), 1 urgent (square with "!"), 2 high (3 filled bars), 3 medium (2), 4 low (1), the rest outlined. Names `common.glyph.priority_*`, or `label` (the tenant's term). Colours are the `--dq-priority-*` tokens.
- `SlaCountdown`: `minutes` < 0 breached, `null` no SLA, `paused` wins; `warnAt` (default 90) sets at-risk. Glyph shape (clock, clock with dot, clock with "!", pause) plus words ("2h 10m left", "Breached 15m ago"); durations use `Intl` unit formatting through `useFormat`. No live region: the caller re-renders at a slow cadence and the text is not announced per tick.
- `SecurityLevelChip`: a `Chip` with the lock icon and the level name; a `group` named by `a11y.security.level.aria`. Render only for people allowed to see the level.
- `ProgressRing`: `role="progressbar"` with `aria-valuemin/max/now` and a localised `aria-valuetext`; the number is in the centre (`children` replaces it, `valueText` replaces the spoken value). Arc animation is off under reduced motion; Highlight/GrayText in forced colours.
- `StatTile`: label, value, hint; `tone` tints the value only. `PropertyRow`: label plus value slot; `htmlFor` makes the label a real `<label>`, otherwise a named `group`. `MiniRow`: one-line row; `onPress` makes the whole row a React Aria button (`active` sets `aria-current`), so `trailing` must hold no buttons then.
- `FilterChips`: `filters` `[{ id, fieldLabel, opLabel, valueLabel }]` over `Chip` (remove button, Backspace/Delete), a named list, "Clear all" from two filters, and focus moves to the neighbouring chip after a removal.
- New tokens: `--dq-status-*` (spec 2.4 values, triage uses the proposed `#DF7925`) and `--dq-priority-*`. Contrast pairs added for every glyph colour on the surfaces it appears on (3:1). Status triage/backlog/started/completed/canceled are 3:1 on `bg-surface` and `bg-raised` only (not on hover/selected rows: 2.7 to 2.9:1); the glyph shape, not the colour, carries meaning there. New strings: `common.glyph.*`, `common.sla.*`, `common.filters.clear.label`, `a11y.filters.active.aria`, `a11y.security.level.aria` (with `_context`). New icons: `clockDot`, `clockAlert`, `pause`.

### Group 6: Deferred

- **`SlaCountdown`:** a built-in ticker (the mock has none either); the spec's `notify.sla.state.*` names and `Intl.DurationFormat` (not in the browser floors yet, so units go through `Intl.NumberFormat`).
- **`StatusIcon`:** the admin-colour auto-darken (`ensureContrast`) lives in the caller; `size` is `sm|md|lg`, not a number. Spec 2.4 asks for the pie at 25/50/75 % "by order inside the category": the caller computes `progress`.
- **`ProgressRing`:** indeterminate state. **`MiniRow`:** a trailing action next to a pressable row (needs a split row). **`FilterChips`:** operator-aware editing (that is `FilterBuilder`, a later group); status/priority wording comes from the caller's terminology.
- Health glyphs (on track / at risk / off track) and `HealthChip` are a later group.

## Components (group 7: pickers, tabs, dates, issue rows)

`Picker`, `Tabs` (`TabPanel`), `DatePicker`, `IssueFields` (`StatusPicker`, `PriorityPicker`, `AssigneePicker`, `LabelPicker`), `IssueRow` (`GroupHeaderRow`, `issueRowKeyDown`), `IssueCard`. All store-free: options and values in, change out; labels are translated by the caller or come from `common.*` / `a11y.*`.

- `Picker`: non-modal `Popover` with a combobox input (`aria-expanded`, `aria-controls`, `aria-autocomplete`, `aria-activedescendant`; focus never leaves the input) over a `listbox` (`aria-multiselectable` in multi). Local options are scored (prefix, word prefix, substring/keywords, accent-folded); `load(query, { signal })` is debounced 150 ms and aborted per keystroke, with a busy note and an inline error note. Arrows, Home/End (empty query or Ctrl), PageUp/PageDown (8), Enter picks (multi stays open), Space toggles in multi on an empty query, Backspace on an empty query removes the last, Mod+Enter commits and closes, Esc clears the query then closes, Tab closes. Keys during IME composition are ignored and Esc is not passed on; Enter goes through `useImeSafeEnter`. A polite status region says the count once per settled result set (300 ms), or "No matches". Rows are at least `--dq-hit-min`; the highlight ring is separate from the selected fill, check and bold.
- Long lists are capped (`limit`, default 100) with a "N more, type to narrow" note, not virtualised.
- `Tabs`: roving tabindex, arrows (mirrored in RTL), Home/End, disabled tabs skipped, `activation` `auto|manual`, counts formatted with `useFormat` and part of the name; `TabPanel` is the tab stop into the content. `idBase` must be unique per tab set on a page.
- `DatePicker`: React Aria `Calendar` (locale weeks, numerals, per-day full-date labels; arrows, Home/End, PageUp/PageDown, Shift+Page) in a non-modal popover, locale from `useFormat().locale`; value ISO `yyyy-mm-dd` (floating date, shown through `fmt.dateOnly`); `min`/`max`; Clear button. `@internationalized/date` is now a direct dependency (it was already installed by React Aria).
- `IssueFields`: pickers compose `Picker`; `bare` shows only the glyph and keeps the name in `aria-label`. Priority levels 1..4 then 0; assignee `null` is unassigned.
- `IssueRow` is an `article` of `--dq-row-h` (not under `--dq-hit-min`); checkbox selects, the title button opens, Space and Enter work on the focused row (also through `issueRowKeyDown` inside a `VirtualList` row), `actions` is a Menu behind a More button (the single-pointer route for row commands). `GroupHeaderRow` is a heading with a disclosure button.
- `IssueCard` takes the U45 reorder kit's `itemProps(id)` as `reorder` (Space lifts, arrows move, Space/Enter drops, Esc cancels, Alt+Arrow direct, announced) and the board's pointer handlers as `pointerProps`; `actions` replaces dragging for single-pointer users (WCAG 2.5.7). Selected shows a tick as well as the fill. The board that owns the cards must offer a position-change path (for example Move up/Move down through the reorder kit's `handleProps`, or a "Move to position…" action) as well as a column move: the `actions` menu alone only covers what the board puts in it (WCAG 2.5.7).
- New strings: `common.picker.*`, `common.date.*`, `common.issue.*`, `a11y.issue.*` (with `_context`).

### Group 7: Deferred

- **`Picker`:** virtualised list (needs a combobox variant of `VirtualList`), grouping and sticky sections, `creatable`, `numberKeys`, `allowNone`, `pinSelected`, chips trigger (`PickerField`), phone bottom sheet, `maxVisible`, `disabledReason`, the recents/suggested state, and the per-shortcut openers (`S`, `P`, `A`, `L`: feature wiring).
- **`DatePicker`:** typed/natural-language input and presets, range mode, `TimeField`, week start and time zone from prefs (the locale decides for now), month slide animation, phone sheet.
- **`Tabs`:** overflow "More" menu, vertical orientation, route tabs (`href`), `lazy`/`keepMounted`, the sliding indicator.
- **`IssueRow`:** swipe actions (the mock has them; the `actions` menu is the accessible route), fixed column widths per container (hidden at 45rem for now), `updated` formatting stays with the caller. **`IssueCard`:** pointer drag is the board's job (`Board` is a later group); the card only accepts the handlers.
- **`IssueFields`:** async assignee search is a pass-through `load` on `AssigneePicker`, not wired to a store; status colour auto-darken stays with the caller.
- Contrast: selected-row and hover-row pairs for text are the existing `text-primary` / `text-secondary` on `bg-hover` and `bg-selected`; the picker placeholder uses `text-secondary` because `text-tertiary` is not 4.5:1 on `bg-raised`.

## Components (group 8: board, comments, composer, issue properties)

`Board`, `CommentThread`, `ReplyComposer`, `IssueProperties`, and the shared `VisibilitySwitch` (in `components/<Name>/`, exported from the barrel). All store-free: data in, callbacks out, labels translated by the caller or from `common.*`, `a11y.*`, `dnd.*`.

- `Board`: `columns` `[{ id, title, items }]`, `renderCard(item, cardProps)` (spread `cardProps` on `IssueCard`: `reorder`, `pointerProps`, `dragging`, `actions`), one `onMove({ id, from: { columnId, index }, to: { columnId, index } })` for every route, applied by the parent. Routes (WCAG 2.5.7): pointer drag with a 4 px threshold (mouse and pen, between and within columns, a drop line, Esc cancels, rects measured once); keyboard on a focused card (Space lifts, Up/Down change the position, Left/Right the column mirrored in RTL, Space/Enter drops, Esc cancels, Alt+Arrow moves in the column, `[` and `]` move to the previous or next column at once); and the card menu (Move to a column, Move up/down/top/bottom). The lift is board-level (`lift.js`): Space lifts and remembers the origin, arrows preview the move (the parent applies each `onMove`), Space or Enter drops, Escape moves the card back to its original column and position and says "Cancelled"; Alt+Arrow steps go through the `@/platform/dnd` kit per column. One board live region speaks lift, moves, drops and cancels ("Moved ENG-1 to Done, position 2 of 5"). Focus stays on the moved card after a column change and goes to a neighbour when the focused card disappears. IME composition keys are ignored. `perColumn` (default 60) with a "N more" button.
- `CommentThread`: list (`ol`, internal comments tinted with a lock chip and the words "Internal note"), `Composer`, `onSubmit({ body, internal })`, optional `onDelete(id)` (focus goes to the next comment, then the composer), `renderBody` for rich text. `canInternal` false never renders internal comments (defence in depth: the server must still not send them) and hides the switch (customer view), `customerFacing` false is internal only. The composer starts **internal** (the safe choice) unless the app passes `defaultVisibility` (the staff member's last used value, F05 `comments.default_visibility`: `last_used` for staff, with a confirm when switching to external, which this kit leaves to the app via `onVisibilityChange`). The visibility choice is `VisibilitySwitch`: a `radiogroup` of segments with icon, text and a check mark on the selected one, a thick border, and a hint line that is the group's description ("Internal note, the customer cannot see this"); the internal composer is also tinted. No confirmation step. `Mod+Enter` sends, Enter is a line break, an IME-confirming Enter does nothing. The draft lives in the composer, survives re-renders, is cleared only after `onSubmit` resolves and only if nothing was typed meanwhile; a rejected send keeps it and shows an error; a polite status says "Comment posted" once.
- `ReplyComposer`: external reply or internal note, From line, canned responses (`Picker`, merge fields `{{customer.name}}` from `mergeContext`), macros and send-and-set-status (`Menu`), translate-my-reply preview (the caller's `translate`; with the preview on, `onSend` gets the merged body plus `translation: { language, text }` with exactly the previewed text), same draft, IME and failure behaviour. The leader chord (`Mod+Shift+Space` then I, T, R, M, A, S) is **not** built in: the kit never imports the keymap. The app binds the chord and uses `inputRef` (focus the field) and `sendMenuOpen`/`onSendMenuOpenChange` (open the send-as menu); the `Kbd` hints of the mock are left out until those actions exist.
- `IssueProperties`: `issue` plus option lists in, `onChange(patch)` with the changed field only (`statusId`, `priority`, `assigneeId`, `labelIds`, `projectId`, `cycleId`, `dueDate`; an emptied reference is `null`). `terms` renames row labels (`status`, `priority`, `assignee`, `labels`, `project`, `cycle`, `due`, `estimate`). `readOnly` shows text values with the same glyphs. Project and cycle rows are omitted when their lists are empty. Estimate is shown, not edited.
- New strings: `common.board.*`, `common.comment.*`, `common.reply.*`, `common.issue.{cycle,project,due,estimate,none}.*`, `a11y.comment.delete.aria`, `a11y.issue.{cycle,project}.trigger.aria`, `a11y.issue.properties.aria`, `dnd.board.{moved,dropped}.message` (with `_context`). Customer wording uses `{term.customer.one|lower}`. New contrast pairs: text, danger text, focus ring and the warning border on `warning-subtle` (internal surface), accent on `bg-sunken` (board drop highlight).
- New shared piece: `primitives/use-draft-send.js` (draft, send, failure, focus return, IME-safe `Mod+Enter`).

### Group 8: Deferred

- **`Board`:** virtualised columns (spec 4.5 wants one `VirtualList` per column; cards render up to `perColumn` for now), touch drag (touch scrolls; the card menu is the route, long-press drag is not built), auto-scroll while dragging at the board edges, a drag overlay clone in the layer root (the dragged card stays in place at 50 % opacity with a drop line), WIP limits and swimlanes, column collapse, "Move to position…" with a typed number.
- **`CommentThread`/`ReplyComposer`:** rich text and mentions (the mock used `RichTextEditor`; the composers are plain `Textarea`, `renderBody` covers display), attachments, the `draftKey` IndexedDB draft, comment editing, replies and resolve, the once-per-session "now visible to the customer" chip (the always-visible hint and switch state replace it), translate chrome on comments, `pending`/`failed` rows in the thread (a failed send keeps the draft instead), the `Shift+A` attach key. `ReplyComposer`: file attachments, the `/` canned trigger (the Canned button opens a searchable picker instead), the chord (see above).
- **`IssueProperties`:** estimate editing, custom-field rows, security level, and the `Alt`-letter openers (feature wiring). Rows follow a fixed order.
