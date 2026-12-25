import { useRef, useState } from 'react';
import { locate } from './model.js';

/**
 * Board-level keyboard lift. The card's column changes while it is lifted, so the lift cannot live in a column's
 * reorder kit: it is kept here with the place it was lifted from. Moves while lifted go to `onMove` at once
 * (as in the reorder kit, the parent shows the preview), Space or Enter drops (keeps it), Escape moves the card
 * back to the original column and position. Losing focus to outside the board ends the lift without a move.
 * @param {{ columns: import('./model.js').BoardColumn[], moves: ReturnType<typeof import('./useBoardMoves.js').useBoardMoves> }} o
 */
export function useBoardLift({ columns, moves }) {
  const [lift, setLift] = useState(
    /** @type {{ id: string, origin: { columnId: string, index: number } } | null} */ (null),
  );
  const latest = useRef(columns);
  latest.current = columns;
  const at = (/** @type {string} */ id) => locate(latest.current, id);
  return {
    liftedId: lift?.id ?? null,
    pick(/** @type {string} */ id) {
      const here = at(id);
      if (!here) return;
      setLift({ id, origin: { columnId: here.col.id, index: here.index } });
      moves.announce('picked_up', here.item, here.col, [here.index, here.col.items.length]);
    },
    drop(/** @type {string} */ id) {
      const here = at(id);
      setLift(null);
      if (here) moves.announce('dropped', here.item, here.col, [here.index, here.col.items.length]);
    },
    cancel(/** @type {string} */ id) {
      const from = lift?.origin;
      const here = at(id);
      setLift(null);
      if (!from || !here) return;
      moves.moveTo(id, from.columnId, from.index, { silent: true, keyboard: true });
      const col = latest.current.find((c) => c.id === from.columnId);
      if (col) {
        const total = col.items.length + (here.col.id === col.id ? 0 : 1);
        moves.announce('cancelled', here.item, col, [from.index, total]);
      }
    },
    end: () => setLift(null),
  };
}
