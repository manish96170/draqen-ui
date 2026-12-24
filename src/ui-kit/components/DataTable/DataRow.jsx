const cellText = (/** @type {any} */ c, /** @type {any} */ row) =>
  c.render ? c.render(row) : String(row[c.id] ?? '');

/** @param {number} rows @param {number} [max] @param {number} [rowHeight] */
export function autoHeightCss(rows, max = 14, rowHeight = 0) {
  const row = rowHeight ? `${rowHeight}px` : 'max(var(--dq-row-h), var(--dq-hit-min))';
  return `calc(${Math.max(1, Math.min(rows, max))} * ${row} + max(var(--dq-row-h-sm), var(--dq-hit-min)))`;
}

/**
 * The cells of one virtual row (the row element itself is the VirtualList's, which owns focus).
 * @param {{ columns: any[], row: any, onSelect?: (row: any) => void, onOpen?: (row: any) => void }} p
 */
export function DataRow({ columns, row, onSelect, onOpen }) {
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the enclosing row is the focus target; this only forwards pointer input
    <div
      role="presentation"
      className="dq-table__cells"
      onClick={() => onSelect?.(row)}
      onDoubleClick={() => onOpen?.(row)}
    >
      {columns.map((c, k) => (
        // biome-ignore lint/a11y/useFocusableInteractive: cells are not interactive; the row is focusable
        // biome-ignore lint/a11y/useSemanticElements: a div grid keeps the virtual rows absolutely positioned
        <div key={c.id} role="gridcell" aria-colindex={k + 1} className="dq-table__td">
          {cellText(c, row)}
        </div>
      ))}
    </div>
  );
}

/** Enter opens the row, Space selects it (only when the row itself has focus, not an editor inside it). @param {import('react').KeyboardEvent} e @param {any} row @param {{ onSelect?: (r: any) => void, onOpen?: (r: any) => void }} h */
export function rowKey(e, row, h) {
  if (!(e.target instanceof HTMLElement) || e.target.dataset.row === undefined) return;
  // biome-ignore lint/plugin: Enter on a focused row (not a text field) opens it
  if (e.key === 'Enter') h.onOpen?.(row);
  else if (e.key === ' ') {
    e.preventDefault();
    h.onSelect?.(row);
  }
}
