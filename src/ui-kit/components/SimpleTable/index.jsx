import { useT } from '@/platform/i18n/react.js';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Skeleton } from '../Skeleton/index.jsx';
import css from './SimpleTable.css?dq';

/**
 * Static auto-height table for short lists (use DataTable past ~100 rows). Native `<table>`, so screen readers
 * get row and column counts for free. `columns`: `{ id, header, render?(row), align?: 'end' }` (headers are
 * translated by the caller). `onRowClick` makes rows activatable with Enter or Space; the row of `selectedId`
 * gets `aria-current`. `label` names the table. `loading` shows skeleton rows of the same height.
 * @typedef {{ id: string, header: import('react').ReactNode, render?: (row: any) => import('react').ReactNode, align?: 'end' }} SimpleColumn
 * @typedef {{ columns: SimpleColumn[], rows: any[], label: string, getRowId?: (row: any) => string,
 *   empty?: import('react').ReactNode, loading?: boolean, onRowClick?: (row: any) => void, selectedId?: string,
 *   className?: string }} SimpleTableProps
 * @param {SimpleTableProps} props
 */
export function SimpleTable({
  columns,
  rows,
  label,
  getRowId = (r) => r.id,
  empty,
  loading,
  onRowClick,
  selectedId,
  className,
}) {
  useKitStyles('simpletable', css);
  const t = useT();
  const span = columns.length;
  const press = (
    /** @type {import('react').KeyboardEvent<HTMLElement>} */ e,
    /** @type {any} */ r,
  ) => {
    // biome-ignore lint/plugin: Enter on a focused row (not a text field) activates it
    if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    onRowClick?.(r);
  };
  return (
    <div className={cx('dq-stbl__wrap', className)}>
      <table className="dq-stbl" aria-label={label} aria-busy={loading || undefined}>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.id} scope="col" data-align={c.align}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading &&
            [0, 1, 2].map((n) => (
              <tr key={n}>
                <td colSpan={span}>
                  <Skeleton width="50%" height="0.75em" />
                </td>
              </tr>
            ))}
          {!loading && rows.length === 0 && (
            <tr>
              <td colSpan={span} className="dq-stbl__empty">
                {empty ?? t('common.table.empty.label')}
              </td>
            </tr>
          )}
          {!loading &&
            rows.map((r) => {
              const id = getRowId(r);
              return (
                <tr
                  key={id}
                  className={onRowClick ? 'dq-stbl__row--act' : undefined}
                  data-selected={id === selectedId ? '' : undefined}
                  aria-current={id === selectedId ? 'true' : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  onClick={onRowClick && (() => onRowClick(r))}
                  onKeyDown={onRowClick && ((e) => press(e, r))}
                >
                  {columns.map((c) => (
                    <td key={c.id} data-align={c.align}>
                      {c.render ? c.render(r) : r[c.id]}
                    </td>
                  ))}
                </tr>
              );
            })}
        </tbody>
      </table>
    </div>
  );
}
