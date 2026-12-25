import { useRef } from 'react';
import { ReorderLiveRegion } from '@/platform/dnd/index.js';
import { useT } from '@/platform/i18n/react.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Column } from './Column.jsx';
import css from './Board.css?dq';
import { useBoardFocus } from './useBoardFocus.js';
import { useBoardMoves } from './useBoardMoves.js';
import { useBoardLift } from './lift.js';
import { useLimits } from './useLimits.js';
import { useBoardApi } from './useBoardApi.js';

/**
 * Kanban board. Store-free: `columns` are `{ id, title, items: [{ id, ... }] }` (titles already translated),
 * `renderCard(item, cardProps)` returns the card (spread `cardProps` on the kit `IssueCard`: `reorder`,
 * `pointerProps`, `dragging`, `actions`), and every change arrives as `onMove({ id, from: { columnId, index },
 * to: { columnId, index } })` (`to.index` is the position in the column after the move); the parent applies it.
 * Ways to move a card, all ending in `onMove` and one polite announcement ("Moved ENG-1 to Done, position 2 of 5"):
 * pointer drag (mouse and pen: between and within columns, a drop line shows the place, Esc cancels), the
 * keyboard (Space lifts, Up and Down change the position, Left and Right the column, Space or Enter drops, Esc
 * cancels; `[` and `]` move to the previous or next column at once; Alt+Arrow moves in the column), and the card's
 * actions menu (Move to a column, Move up, down, to top, to bottom: no drag needed, WCAG 2.5.7). Focus stays on
 * the moved card, and goes to a neighbour when the focused card disappears. Columns show `perColumn` cards, then
 * a "N more" button. `nameOf(item)` is what is announced (default `item.key ?? item.id`).
 * @typedef {{ columns: import('./model.js').BoardColumn[], renderCard: (item: any, card: Record<string, any>) => import('react').ReactNode,
 *   onMove: (m: { id: string, from: { columnId: string, index: number }, to: { columnId: string, index: number } }) => void,
 *   label: string, perColumn?: number, nameOf?: (item: any) => string }} BoardProps
 * @param {BoardProps} props
 */
export function Board({
  columns,
  renderCard,
  onMove,
  label,
  perColumn = 60,
  nameOf = (i) => String(i.key ?? i.id),
}) {
  useKitStyles('board', css);
  const t = useT();
  const root = useRef(/** @type {HTMLDivElement | null} */ (null));
  const lim = useLimits(perColumn);
  const moves = useBoardMoves({ columns, onMove, nameOf, t, reveal: lim.reveal });
  const lift = useBoardLift({ columns, moves });
  const focus = useBoardFocus(root, moves.focusRequest, columns, lift.end);
  const { api, step, pointer } = useBoardApi({
    columns,
    onMove,
    nameOf,
    renderCard,
    onMore: lim.more,
    moves,
    lift,
    root,
  });
  const cols = columns.map((c) => ({ id: c.id, title: c.title }));
  return (
    // biome-ignore lint/a11y/useSemanticElements: a named group of columns; a fieldset is for form controls
    <div
      ref={root}
      className="dq-board"
      role="group"
      aria-label={label}
      onFocus={focus.track}
      onBlur={focus.onBlur}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && pointer.dragging()) pointer.cancel();
      }}
    >
      {columns.map((col) => (
        <Column
          key={col.id}
          col={col}
          shown={col.items.slice(0, lim.limit(col.id))}
          cols={cols}
          api={api}
          step={step}
        />
      ))}
      <ReorderLiveRegion message={moves.message} />
    </div>
  );
}
