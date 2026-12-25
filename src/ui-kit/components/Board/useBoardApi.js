import { useState } from 'react';
import { clamp, locate } from './model.js';
import { useBoardPointer } from './pointer.js';

/**
 * The functions the columns call: `go` (menu and kit moves; `quiet` is the kit's own in-column step, announced by
 * the kit), `step` (column move), pointer drag and the "N more" limit.
 * @param {{ columns: import('./model.js').BoardColumn[], onMove: (m: any) => void, nameOf: (i: any) => string,
 *   renderCard: (item: any, card: any) => import('react').ReactNode, perColumn: number, moves: ReturnType<typeof import('./useBoardMoves.js').useBoardMoves>,
 *   root: import('react').RefObject<HTMLElement | null> }} o
 */
export function useBoardApi({ columns, onMove, nameOf, renderCard, perColumn, moves, root }) {
  const [limits, setLimits] = useState(/** @type {Record<string, number>} */ ({}));
  const pointer = useBoardPointer(root, (id, columnId, index) =>
    moves.moveTo(id, columnId, index, 'dropped'),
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
    else moves.moveTo(id, to, at);
  };
  const step = (/** @type {string} */ id, /** @type {string} */ from, /** @type {number} */ d) => {
    const i = clamp(columns.findIndex((c) => c.id === from) + d, 0, columns.length - 1);
    if (columns[i] && columns[i].id !== from)
      moves.moveTo(id, columns[i].id, locate(columns, id)?.index ?? 0);
  };
  const api = {
    renderCard,
    nameOf,
    go,
    pointerProps: pointer.pointerProps,
    drag: pointer.drag,
    onMore: (/** @type {string} */ id) =>
      setLimits((l) => ({ ...l, [id]: (l[id] ?? perColumn) + perColumn })),
  };
  return { api, step, pointer, limits };
}
