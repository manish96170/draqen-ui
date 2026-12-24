import { useT } from '@/platform/i18n/react.js';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { VirtualList } from '../VirtualList/index.jsx';
import css from './DataTable.css?dq';
import { DataRow, autoHeightCss, rowKey } from './DataRow.jsx';
import { Header } from './Header.jsx';
import { useColumnWidths } from './useColumnWidths.js';

/**
 * Sortable, resizable table over fixed-height rows, virtualised (roving row focus, `aria-rowcount` and
 * `aria-rowindex` count the header row). `columns`: `{ id, header, label?, width?, minWidth?, sortable?,
 * resizable?, render?(row) }`. `sort` is `{ id, dir: 'asc' | 'desc' } | null`; sort `rows` yourself in `onSort`.
 * Enter on a row calls `onRowOpen`, Space or click calls `onSelect` (and sets the active row). `autoHeight` sizes
 * to the rows (up to `maxRows`) instead of filling the parent. `loading` shows skeleton rows.
 * @typedef {{ columns: any[], rows: any[], label: string, getRowId?: (row: any) => string,
 *   sort?: { id: string, dir: 'asc' | 'desc' } | null, onSort?: (s: { id: string, dir: 'asc' | 'desc' } | null) => void,
 *   selectedId?: string, onSelect?: (row: any) => void, onRowOpen?: (row: any) => void,
 *   onActiveChange?: (row: any, index: number) => void, rowHeight?: number, loading?: boolean,
 *   empty?: import('react').ReactNode, autoHeight?: boolean, maxRows?: number, className?: string }} DataTableProps
 * @param {DataTableProps} props
 */
export function DataTable(props) {
  useKitStyles('datatable', css);
  const { columns, rows, label, sort, onSort, selectedId, onSelect, onRowOpen } = props;
  const { getRowId = (/** @type {any} */ r) => r.id, loading, empty, autoHeight } = props;
  const [widths, setWidth] = useColumnWidths(columns);
  const t = useT();
  const total = columns.reduce((n, c) => n + widths[c.id], 0);
  const cols = columns.map((c) => `${widths[c.id]}px`).join(' ');
  const view = autoHeight
    ? { height: autoHeightCss(rows.length, props.maxRows, props.rowHeight) }
    : undefined;
  return (
    <div className={cx('dq-table', props.className)} style={view}>
      {/* biome-ignore lint/a11y/useSemanticElements: virtualised rows cannot use a native table */}
      <div
        role="grid"
        aria-label={label}
        aria-rowcount={rows.length + 1}
        aria-colcount={columns.length}
        aria-busy={loading || undefined}
        className="dq-table__grid"
        style={/** @type {any} */ ({ '--dq-table-cols': cols, width: total })}
      >
        <Header columns={columns} widths={widths} sort={sort} onSort={onSort} onResize={setWidth} />
        <VirtualList
          role="rowgroup"
          count={rows.length}
          rowHeight={props.rowHeight}
          rowOffset={1}
          rowClass="dq-table__row"
          rowKey={(i) => getRowId(rows[i])}
          loading={loading}
          empty={empty ?? t('common.table.empty.label')}
          isSelected={(i) => getRowId(rows[i]) === selectedId}
          onActiveChange={(i) => props.onActiveChange?.(rows[i], i)}
          onRowKeyDown={(e, i) => rowKey(e, rows[i], { onSelect, onOpen: onRowOpen })}
          renderRow={(i) => (
            <DataRow columns={columns} row={rows[i]} onSelect={onSelect} onOpen={onRowOpen} />
          )}
        />
      </div>
    </div>
  );
}
