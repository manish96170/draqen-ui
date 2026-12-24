import { useHeaderRoving } from './useHeaderRoving.js';
import { Icon } from '../Icon/index.jsx';
import { ResizeHandle } from './ResizeHandle.jsx';

/** @param {'asc' | 'desc' | undefined} dir */
const ariaSort = (dir) => (dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : undefined);

/** Id of the first header control, which holds the tab stop. @param {any[]} columns */
const firstControl = (columns) => {
  const c = columns.find((x) => x.sortable || x.resizable !== false);
  return c && (c.sortable ? `s:${c.id}` : `r:${c.id}`);
};

/** @typedef {{ id: string, dir: 'asc' | 'desc' }} Sort */

/** Next sort for a click on a column: ascending, descending, then off. @param {Sort | null | undefined} sort @param {string} id @returns {Sort | null} */
export const nextSort = (sort, id) => {
  if (!sort || sort.id !== id) return { id, dir: 'asc' };
  return sort.dir === 'asc' ? { id, dir: 'desc' } : null;
};

/**
 * Header row. A sortable column is a button with `aria-sort` on its columnheader; the chevron shows the direction
 * (shape, not only colour). Resizable columns end in a ResizeHandle.
 * @param {{ columns: any[], widths: Record<string, number>, sort?: { id: string, dir: 'asc' | 'desc' } | null,
 *   onSort?: (s: { id: string, dir: 'asc' | 'desc' } | null) => void, onResize: (id: string, w: number) => void }} props
 */
export function Header({ columns, widths, sort, onSort, onResize }) {
  const { tab, onKeyDown, onFocus } = useHeaderRoving(firstControl(columns));
  return (
    // biome-ignore lint/a11y/useFocusableInteractive: header rows are not interactive; the sort button and handle are
    // biome-ignore lint/a11y/useSemanticElements: div grid, see DataTable
    <div
      role="row"
      aria-rowindex={1}
      className="dq-table__head"
      onKeyDown={onKeyDown}
      onFocus={onFocus}
    >
      {columns.map((c, i) => {
        const dir = sort && sort.id === c.id ? sort.dir : undefined;
        return (
          // biome-ignore lint/a11y/useFocusableInteractive: the sort button inside is the focus target
          // biome-ignore lint/a11y/useSemanticElements: div grid, see DataTable
          <div
            key={c.id}
            role="columnheader"
            aria-colindex={i + 1}
            aria-sort={c.sortable ? (ariaSort(dir) ?? 'none') : undefined}
            className="dq-table__th"
          >
            {c.sortable ? (
              <button
                type="button"
                className="dq-table__sort"
                data-hctl={`s:${c.id}`}
                tabIndex={tab(`s:${c.id}`)}
                onClick={() => onSort?.(nextSort(sort, c.id))}
              >
                <span className="dq-table__th-text">{c.header}</span>
                {dir && <Icon name={dir === 'asc' ? 'chevronUp' : 'chevronDown'} size={12} />}
              </button>
            ) : (
              <span className="dq-table__th-text">{c.header}</span>
            )}
            {c.resizable !== false && (
              <ResizeHandle
                name={c.label ?? (typeof c.header === 'string' ? c.header : c.id)}
                width={widths[c.id]}
                min={c.minWidth}
                hctl={`r:${c.id}`}
                tabIndex={tab(`r:${c.id}`)}
                onResize={(w) => onResize(c.id, w)}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
