import { Icon } from '../Icon/index.jsx';

/**
 * One row. `itemProps` come from the reorder kit (key handling, lift state). The grip is for pointer only:
 * keyboard users move rows with the item itself or the up/down buttons.
 * @param {{ id: string, index: number, total: number, drag: { from: number, over: number } | null,
 *   itemProps: Record<string, unknown>, buttons: import('react').ReactNode,
 *   onDrag: { start: (i: number, y: number) => void, track: (y: number) => void, end: (commit: boolean) => void },
 *   children?: import('react').ReactNode }} p
 */
export function SortableItem({ index, total, drag, itemProps, buttons, onDrag, children }) {
  const over = drag && drag.over === index && drag.from !== index;
  return (
    <li
      className="dq-sortable__item"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the reorder kit drives the item itself, so it must be focusable
      tabIndex={0}
      aria-posinset={index + 1}
      aria-setsize={total}
      data-dragging={drag?.from === index ? '' : undefined}
      data-drop={over ? (drag.over < drag.from ? 'before' : 'after') : undefined}
      {...itemProps}
    >
      <span
        className="dq-sortable__grip"
        aria-hidden="true"
        onPointerDown={(e) => {
          if (e.button > 0) return;
          e.preventDefault();
          e.currentTarget.setPointerCapture?.(e.pointerId);
          onDrag.start(index, e.clientY);
        }}
        onPointerMove={(e) => onDrag.track(e.clientY)}
        onPointerUp={() => onDrag.end(true)}
        onPointerCancel={() => onDrag.end(false)}
      >
        <Icon name="drag" size={14} />
      </span>
      <div className="dq-sortable__body">{children}</div>
      <span className="dq-sortable__moves">{buttons}</span>
    </li>
  );
}
