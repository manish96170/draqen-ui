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
