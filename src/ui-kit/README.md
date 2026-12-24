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
