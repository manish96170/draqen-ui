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
 * Every move that is not the Alt+Arrow step of the reorder kit (menu, lifted arrows, `[` `]`, pointer drop):
 * validates, calls `onMove`, announces "Moved ENG-1 to Done, position 2 of 5" once, makes the target column show
 * the card (`reveal`) and asks for focus on the card when its element is re-created or the move was by keyboard.
 * `announce(kind, ...)` speaks lift, drop and cancel.
 * @param {{ columns: import('./model.js').BoardColumn[], onMove: (m: any) => void, nameOf: (item: any) => string,
 *   t: (k: string, p?: Record<string, unknown>) => string, reveal: (columnId: string, index: number) => void }} o
 */
export function useBoardMoves({ columns, onMove, nameOf, t, reveal }) {
  const [message, say] = useMessage();
  const focusRequest = useRef(/** @type {string | null} */ (null));
  const announce = (
    /** @type {string} */ kind,
    /** @type {any} */ item,
    /** @type {{ title: string }} */ col,
    /** @type {[number, number]} */ [index, total],
  ) =>
    say(
      // i18n-key: dnd.board.moved.message, dnd.board.dropped.message, dnd.board.picked_up.message, dnd.board.cancelled.message
      t(`dnd.board.${kind}.message`, {
        name: nameOf(item),
        column: col.title,
        position: index + 1,
        total,
      }),
    );
  const moveTo = (
    /** @type {string} */ id,
    /** @type {string} */ toColumn,
    /** @type {number} */ at,
    /** @type {{ kind?: string, keyboard?: boolean, silent?: boolean }} */ opt = {},
  ) => {
    const from = locate(columns, id);
    const to = columns.find((c) => c.id === toColumn);
    if (!from || !to) return false;
    const same = from.col.id === to.id;
    const total = to.items.length + (same ? 0 : 1);
    const index = clamp(at, 0, total - 1);
    if (same && index === from.index) return false;
    onMove({
      id,
      from: { columnId: from.col.id, index: from.index },
      to: { columnId: to.id, index },
    });
    reveal(to.id, index);
    if (!same || opt.keyboard) focusRequest.current = id;
    if (!opt.silent) announce(opt.kind ?? 'moved', from.item, to, [index, total]);
    return true;
  };
  return { message, moveTo, focusRequest, announce, say };
}
