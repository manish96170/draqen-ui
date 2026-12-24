/** One windowed row: `position`/`transform` are the virtualiser's inline output (component CSS never positions). */
const ROW_ROLE = { listbox: 'option', list: 'listitem', rowgroup: 'row' };

/**
 * @param {{ i: number, role: 'listbox' | 'list' | 'rowgroup', count: number, rowHeight: number, rowOffset: number, rowClass?: string,
 *   active: boolean, selected?: boolean, onFocusRow: (i: number) => void, children?: import('react').ReactNode }} p
 */
export function VirtualRow({
  i,
  role,
  count,
  rowHeight,
  rowOffset,
  rowClass,
  active,
  selected,
  onFocusRow,
  children,
}) {
  const inGrid = role === 'rowgroup';
  const sets = inGrid
    ? { 'aria-rowindex': i + 1 + rowOffset }
    : { 'aria-posinset': i + 1, 'aria-setsize': count };
  const sel = role === 'list' || selected === undefined ? undefined : selected;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the role is a variable (option, listitem or row)
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: aria-selected is only set for option and row
    <div
      role={ROW_ROLE[role]}
      className={rowClass ? `dq-vl__row ${rowClass}` : 'dq-vl__row'}
      data-row={i}
      data-active={active ? '' : undefined}
      tabIndex={active ? 0 : -1}
      aria-selected={sel}
      data-selected={selected ? '' : undefined}
      {...sets}
      onFocus={(e) => e.target === e.currentTarget && !active && onFocusRow(i)}
      style={{
        position: 'absolute',
        insetBlockStart: 0,
        insetInline: 0,
        height: rowHeight,
        transform: `translateY(${i * rowHeight}px)`,
      }}
    >
      {children}
    </div>
  );
}
