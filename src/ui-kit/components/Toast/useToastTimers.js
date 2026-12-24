import { useCallback, useEffect, useRef } from 'react';

const MIN_RESUME_MS = 2000;

/** Adds timers for new toasts, drops those of removed ones and restarts those of updated ones. @param {Map<number, any>} timers @param {{ id: number, ms: number, rev?: number }[]} items */
function reconcile(timers, items) {
  const live = new Set(items.map((i) => i.id));
  for (const [id, e] of timers) {
    if (live.has(id)) continue;
    clearTimeout(e.h);
    timers.delete(id);
  }
  for (const { id, ms, rev } of items) {
    const cur = timers.get(id);
    if (cur && cur.rev !== rev) {
      clearTimeout(cur.h);
      timers.delete(id);
    }
    if (ms > 0 && !timers.has(id)) timers.set(id, { left: ms, at: 0, h: 0, rev });
  }
}

/**
 * Auto-dismiss timers for the visible toasts (WCAG 2.2.1). The timer of every toast pauses while the pointer is over
 * the region, focus is inside it, or the page is hidden, and resumes with the time that was left (at least 2 s, so
 * a control is never taken away the moment the pointer leaves). `items` is `{ id, ms }` for toasts on screen; `ms`
 * 0 means it stays until dismissed. A new `rev` (an update in place) restarts the timer.
 * @param {{ id: number, ms: number, rev?: number }[]} items
 * @param {(id: number) => void} dismiss
 * @returns {(reason: 'hover' | 'focus', on: boolean) => void} hold
 */
export function useToastTimers(items, dismiss) {
  const timers = useRef(new Map());
  const holds = useRef({ hover: false, focus: false, hidden: false });
  const latest = useRef(dismiss);
  latest.current = dismiss;

  const sync = useCallback(() => {
    const h = holds.current;
    const frozen = h.hover || h.focus || h.hidden;
    for (const [id, e] of timers.current) {
      if (frozen && e.h) {
        clearTimeout(e.h);
        e.h = 0;
        e.left = Math.max(e.left - (Date.now() - e.at), MIN_RESUME_MS);
      } else if (!frozen && !e.h) {
        e.at = Date.now();
        e.h = setTimeout(() => latest.current(id), e.left);
      }
    }
  }, []);

  useEffect(() => {
    reconcile(timers.current, items);
    sync();
  }, [items, sync]);

  useEffect(() => {
    const onVisibility = () => {
      holds.current.hidden = document.visibilityState === 'hidden';
      sync();
    };
    window.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('visibilitychange', onVisibility);
      for (const e of timers.current.values()) clearTimeout(e.h);
      timers.current.clear();
    };
  }, [sync]);

  return useCallback(
    (/** @type {'hover' | 'focus'} */ reason, /** @type {boolean} */ on) => {
      holds.current[reason] = on;
      sync();
    },
    [sync],
  );
}
