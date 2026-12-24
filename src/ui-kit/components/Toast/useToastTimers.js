import { useCallback, useEffect, useRef } from 'react';

const MIN_RESUME_MS = 2000;

/**
 * Auto-dismiss timers for the visible toasts (WCAG 2.2.1). The timer of every toast pauses while the pointer is over
 * the region, focus is inside it, or the page is hidden, and resumes with the time that was left (at least 2 s, so
 * a control is never taken away the moment the pointer leaves). `items` is `{ id, ms }` for toasts on screen; `ms`
 * 0 means it stays until dismissed.
 * @param {{ id: number, ms: number }[]} items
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
    const live = new Set(items.map((i) => i.id));
    for (const [id, e] of timers.current) {
      if (live.has(id)) continue;
      clearTimeout(e.h);
      timers.current.delete(id);
    }
    for (const { id, ms } of items) {
      if (ms > 0 && !timers.current.has(id)) timers.current.set(id, { left: ms, at: 0, h: 0 });
    }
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
