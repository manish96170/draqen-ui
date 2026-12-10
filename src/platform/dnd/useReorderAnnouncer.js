import { useCallback, useEffect, useRef, useState } from 'react';
import { useNamespaces, useT } from '@/platform/i18n/react.js';

const NAMESPACES = ['dnd'];
const CLEAR_MS = 5000;

/** @typedef {{ kind: import('./reorder-session.js').Kind, args: { name: string, position: number, total: number } }} Entry */

/**
 * Polite live-region text for a reorder session. Lift, drop and cancel speak at once; moves are debounced so a
 * held arrow key announces only where it ended. The text clears after 5 s. The entry is translated on render,
 * so a message announced before the `dnd` catalogue arrives is still spoken in words, not as a key.
 * @param {number} debounceMs
 */
export function useReorderAnnouncer(debounceMs) {
  useNamespaces(NAMESPACES);
  const t = useT();
  const [entry, setEntry] = useState(/** @type {Entry | null} */ (null));
  const timers = useRef(
    /** @type {{ move?: ReturnType<typeof setTimeout>, clear?: ReturnType<typeof setTimeout> }} */ ({}),
  );
  const say = useCallback((/** @type {Entry} */ next) => {
    clearTimeout(timers.current.clear);
    setEntry(next);
    timers.current.clear = setTimeout(() => setEntry(null), CLEAR_MS);
  }, []);
  const announce = useCallback(
    (/** @type {Entry['kind']} */ kind, /** @type {Entry['args']} */ args) => {
      clearTimeout(timers.current.move);
      if (kind === 'moved') timers.current.move = setTimeout(() => say({ kind, args }), debounceMs);
      else say({ kind, args });
    },
    [debounceMs, say],
  );
  useEffect(() => {
    const pending = timers.current;
    return () => {
      clearTimeout(pending.move);
      clearTimeout(pending.clear);
    };
  }, []);
  // i18n-key: dnd.reorder.picked_up.message, dnd.reorder.moved.message, dnd.reorder.dropped.message, dnd.reorder.cancelled.message, dnd.reorder.limit.message
  const message = entry ? t(`dnd.reorder.${entry.kind}.message`, entry.args) : '';
  return { message, announce, t };
}
