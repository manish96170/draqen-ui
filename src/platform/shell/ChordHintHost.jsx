import { lazy, Suspense } from 'react';

// The hint starts hidden; the keymap retains pending chord state while this chunk loads.
const Hint = lazy(() =>
  import('@/platform/keymap/ChordHint.jsx').catch(() => ({
    default: /** @type {any} */ (() => null),
  })),
);

export function ChordHintHost() {
  return (
    <Suspense fallback={null}>
      <Hint />
    </Suspense>
  );
}
