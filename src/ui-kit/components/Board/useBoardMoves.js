import { useCallback, useEffect, useRef, useState } from 'react';
import { clamp, locate } from './model.js';

const CLEAR_MS = 5000;

/** Polite live-region text that clears itself. @returns {[string, (m: string) => void]} */
function useMessage() {
  const [message, setMessage] = useState('');
  const timer = useRef(/** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined));
  const say = useCallback((/** @type {string} */ m) => {
    clearTimeout(timer.current);
    setMessage(m);
    timer.current = setTimeout(() => setMessage(''), CLEAR_MS);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return [message, say];
}

/**
 * Every move that is not the keyboard kit's own in-column step (menu, `[` `]`, Left/Right while lifted, pointer
 * drop): validates, calls `onMove`, announces "Moved ENG-1 to Done, position 2 of 5" once and asks for focus on
 * the card when it changed column (its element is re-created there).
 * @param {{ columns: import('./model.js').BoardColumn[], onMove: (m: any) => void, nameOf: (item: any) => string,
 *   t: (k: string, p?: Record<string, unknown>) => string }} o
 */
export function useBoardMoves({ columns, onMove, nameOf, t }) {
  const [message, say] = useMessage();
  const focusRequest = useRef(/** @type {string | null} */ (null));
  const moveTo = (
    /** @type {string} */ id,
    /** @type {string} */ toColumn,
    /** @type {number} */ at,
    kind = 'moved',
  ) => {
    const from = locate(columns, id);
    const to = columns.find((c) => c.id === toColumn);
    if (!from || !to) return;
    const same = from.col.id === to.id;
    const total = to.items.length + (same ? 0 : 1);
    const index = clamp(at, 0, total - 1);
    if (same && index === from.index) return;
    onMove({
      id,
      from: { columnId: from.col.id, index: from.index },
      to: { columnId: to.id, index },
    });
    if (!same) focusRequest.current = id;
    say(
      // i18n-key: dnd.board.moved.message, dnd.board.dropped.message
      t(`dnd.board.${kind}.message`, {
        name: nameOf(from.item),
        column: to.title,
        position: index + 1,
        total,
      }),
    );
  };
  return { message, moveTo, focusRequest };
}
