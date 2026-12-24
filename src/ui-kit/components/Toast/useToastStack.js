import { useCallback, useMemo, useRef, useState } from 'react';

const MAX_VISIBLE = 3; // per kind: errors are never starved by (or starve) other toasts
const BASE_MS = 5000;
const ACTION_MS = 8000;

/** @typedef {import('./context.js').ToastInput & { id: number, rev?: number }} Toast */

/** Errors never time out; a toast with Undo or an action stays at least 8 s (and while hovered or focused). @param {import('./context.js').ToastInput} t */
function lifetime(t) {
  if (t.kind === 'error') return 0;
  const ms = t.durationMs ?? BASE_MS;
  if (ms <= 0) return 0;
  return t.undo || t.action ? Math.max(ms, ACTION_MS) : ms;
}

/**
 * The toast list: `push` (same `id` updates in place), `dismiss`, `undoLast`. At most three are `visible`; the rest
 * wait their turn, so an Undo is never dropped. `timed` is what the timers need for the visible ones.
 */
export function useToastStack() {
  const [items, setItems] = useState(/** @type {Toast[]} */ ([]));
  const seq = useRef(0);
  const revs = useRef(0);
  const latest = useRef(items);
  latest.current = items;
  const visible = useMemo(() => {
    const errors = items.filter((x) => x.kind === 'error').slice(-MAX_VISIBLE);
    const rest = items.filter((x) => x.kind !== 'error').slice(0, MAX_VISIBLE);
    return items.filter((x) => errors.includes(x) || rest.includes(x));
  }, [items]);
  const timed = useMemo(
    () => visible.map((x) => ({ id: x.id, ms: lifetime(x), rev: x.rev })),
    [visible],
  );
  const dismiss = useCallback((/** @type {number} */ id) => {
    setItems((l) => l.filter((x) => x.id !== id));
  }, []);
  const push = useCallback((/** @type {import('./context.js').ToastInput} */ t) => {
    const id = t.id ?? ++seq.current;
    seq.current = Math.max(seq.current, id);
    const rev = ++revs.current;
    setItems((l) =>
      l.some((x) => x.id === id)
        ? l.map((x) => (x.id === id ? { ...t, id, rev } : x))
        : [...l, { ...t, id, rev }],
    );
    return id;
  }, []);
  const undoLast = useCallback(() => {
    const t = [...latest.current].reverse().find((x) => x.undo);
    if (!t) return false;
    t.undo?.();
    dismiss(t.id);
    return true;
  }, [dismiss]);
  return { visible, timed, push, dismiss, undoLast };
}

/** The public API: dismiss and undoLast run through `guarded` so focus inside a removed toast is restored. @param {{ push: Function, dismiss: (id: number) => void, undoLast: () => boolean, guarded: (fn: () => void) => void }} p @returns {import('./context.js').ToastApi} */
export function useToastApi({ push, dismiss, undoLast, guarded }) {
  return useMemo(
    () => ({
      push: /** @type {any} */ (push),
      dismiss: (id) => guarded(() => dismiss(id)),
      undoLast: () => {
        let ran = false;
        guarded(() => {
          ran = undoLast();
        });
        return ran;
      },
    }),
    [push, dismiss, undoLast, guarded],
  );
}
