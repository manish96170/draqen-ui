import { clamp, locate } from './model.js';
import { useBoardPointer } from './pointer.js';

/**
 * The functions the columns call: `go` (menu, lifted arrows and the kit's Alt+Arrow step; `quiet` means the kit
 * announces it), `step` (column move) and the pointer drag.
 * @param {{ columns: import('./model.js').BoardColumn[], onMove: (m: any) => void, nameOf: (i: any) => string,
 *   renderCard: (item: any, card: any) => import('react').ReactNode, onMore: (id: string) => void,
 *   moves: ReturnType<typeof import('./useBoardMoves.js').useBoardMoves>,
 *   lift: ReturnType<typeof import('./lift.js').useBoardLift>, root: import('react').RefObject<HTMLElement | null> }} o
 */
export function useBoardApi({ columns, onMove, nameOf, renderCard, onMore, moves, lift, root }) {
  const pointer = useBoardPointer(root, (id, columnId, index) =>
    moves.moveTo(id, columnId, index, { kind: 'dropped' }),
  );
  const go = (
    /** @type {string} */ id,
    /** @type {string} */ to,
    /** @type {number} */ at,
    quiet = false,
  ) => {
    const from = locate(columns, id);
    if (quiet && from)
      onMove({ id, from: { columnId: to, index: from.index }, to: { columnId: to, index: at } });
    else moves.moveTo(id, to, at, { keyboard: lift.liftedId === id });
  };
  const step = (/** @type {string} */ id, /** @type {string} */ from, /** @type {number} */ d) => {
    const i = clamp(columns.findIndex((c) => c.id === from) + d, 0, columns.length - 1);
    if (columns[i] && columns[i].id !== from)
      moves.moveTo(id, columns[i].id, locate(columns, id)?.index ?? 0, { keyboard: true });
  };
  const api = {
    renderCard,
    nameOf,
    go,
    pointerProps: pointer.pointerProps,
    drag: pointer.drag,
    onMore,
    lift,
  };
  return { api, step, pointer };
}
