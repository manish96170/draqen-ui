import { ReorderLiveRegion, useReorderKeyboard } from '@/platform/dnd/index.js';
import { useT } from '@/platform/i18n/react.js';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './SortableList.css?dq';
import { MoveButtons } from './MoveButtons.jsx';
import { SortableItem } from './SortableItem.jsx';
import { reordered, usePointerDrag } from './pointer.js';

/**
 * Reorderable list. Keyboard and screen readers use the reorder kit (`@/platform/dnd`): Space lifts the focused
 * row, arrows move it, Space or Enter drops, Esc cancels, Alt+Arrow moves without lifting; every step is
 * announced in a polite live region and the row keeps focus. Each row also has Move up and Move down buttons
 * (the same path) and a drag grip for pointer, touch and pen. `onReorder(nextItems, { id, from, to })`.
 * `renderItem(item, index)` returns the row content (already translated); `nameOf(item)` is the name that is
 * announced (default `String(item.label ?? item.id)`).
 * @typedef {{ items: any[], onReorder: (next: any[], move: { id: string, from: number, to: number }) => void,
 *   renderItem: (item: any, index: number) => import('react').ReactNode, label: string,
 *   getId?: (item: any) => string, nameOf?: (item: any) => string, plain?: boolean, empty?: import('react').ReactNode,
 *   className?: string }} SortableListProps
 * @param {SortableListProps} props
 */
export function SortableList(props) {
  useKitStyles('sortablelist', css);
  const { items, onReorder, renderItem, label, plain, empty, className } = props;
  const {
    getId = (/** @type {any} */ i) => i.id,
    nameOf = (/** @type {any} */ i) => String(i.label ?? i.id),
  } = props;
  const t = useT();
  const ids = items.map(getId);
  const byId = new Map(items.map((i) => [getId(i), i]));
  const apply = (/** @type {string} */ id, /** @type {number} */ to, /** @type {number} */ from) =>
    onReorder(reordered(items, from, to), { id, from, to });
  const kit = useReorderKeyboard({ ids, nameOf: (id) => nameOf(byId.get(id)), onMove: apply });
  const { ul, drag, onDrag } = usePointerDrag((from, to) => apply(ids[from], to, from));
  if (items.length === 0)
    return <p className="dq-sortable__empty">{empty ?? t('common.list.empty.label')}</p>;
  return (
    <>
      <ul
        ref={ul}
        className={cx('dq-sortable', plain && 'dq-sortable--plain', className)}
        aria-label={label}
      >
        {items.map((it, i) => (
          <SortableItem
            key={ids[i]}
            id={ids[i]}
            index={i}
            total={items.length}
            drag={drag}
            itemProps={kit.itemProps(ids[i])}
            onDrag={onDrag}
            buttons={
              <MoveButtons kit={kit} id={ids[i]} first={i === 0} last={i === items.length - 1} />
            }
          >
            {renderItem(it, i)}
          </SortableItem>
        ))}
      </ul>
      <ReorderLiveRegion message={kit.message} />
    </>
  );
}
