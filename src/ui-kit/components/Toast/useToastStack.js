import { useCallback, useMemo, useRef, useState } from 'react';

const MAX_VISIBLE = 3;
const BASE_MS = 5000;
const ACTION_MS = 8000;

/** @typedef {import('./context.js').ToastInput & { id: number }} Toast */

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
  const latest = useRef(items);
  latest.current = items;
  const visible = useMemo(() => items.slice(0, MAX_VISIBLE), [items]);
  const timed = useMemo(() => visible.map((x) => ({ id: x.id, ms: lifetime(x) })), [visible]);
  const dismiss = useCallback((/** @type {number} */ id) => {
    setItems((l) => l.filter((x) => x.id !== id));
  }, []);
  const push = useCallback((/** @type {import('./context.js').ToastInput} */ t) => {
    const id = t.id ?? ++seq.current;
    setItems((l) =>
      l.some((x) => x.id === id)
        ? l.map((x) => (x.id === id ? { ...t, id } : x))
        : [...l, { ...t, id }],
    );
    return id;
  }, []);
  const undoLast = useCallback(() => {
    const t = [...latest.current.slice(0, MAX_VISIBLE)].reverse().find((x) => x.undo);
    if (!t) return false;
    t.undo?.();
    dismiss(t.id);
    return true;
  }, [dismiss]);
  return { visible, timed, push, dismiss, undoLast };
}
