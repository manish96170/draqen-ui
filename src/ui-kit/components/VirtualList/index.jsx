import { useImperativeHandle } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './VirtualList.css?dq';
import { windowIndexes } from './keys.js';
import { ListState } from './ListState.jsx';
import { useRoving } from './useRoving.js';
import { useRowHeight, useWindow } from './useWindow.js';
import { VirtualRow } from './VirtualRow.jsx';

const OVERSCAN = 8;
/** @type {import('react').CSSProperties} */
const SCROLLER = { position: 'relative' };
/** @type {import('react').CSSProperties} */
const SPACER = { position: 'relative', width: '100%' };

/**
 * Windowed list of fixed-height rows with one tab stop (roving focus, real DOM focus). Only rows in view plus
 * an overscan, and always the active row, are mounted, so a focused row never unmounts while scrolling.
 * `rowHeight` defaults to `--dq-row-h`. `role`: `listbox` (options), `list` (rows with controls) or `rowgroup`
 * (inside a grid; rows get `aria-rowindex` from `rowOffset + 1`). Keys: Up/Down, Home/End, PageUp/PageDown.
 * `renderRow(i, { active })`, `rowKey(i)` (entity id, never the index). While `loading` or empty it shows
 * `renderState(kind)` or a default (translated text, skeleton rows).
 * @typedef {{ count: number, renderRow: (i: number, s: { active: boolean }) => import('react').ReactNode,
 *   rowKey?: (i: number) => string, rowHeight?: number, role?: 'listbox' | 'list' | 'rowgroup', label?: string,
 *   activeIndex?: number, defaultActiveIndex?: number, onActiveChange?: (i: number) => void,
 *   isSelected?: (i: number) => boolean, onRowKeyDown?: (e: import('react').KeyboardEvent, i: number) => void,
 *   rowOffset?: number, loading?: boolean, skeletonRows?: number, empty?: import('react').ReactNode,
 *   renderState?: (kind: 'empty' | 'loading', rows: number) => import('react').ReactNode,
 *   className?: string, rowClass?: string, style?: import('react').CSSProperties, ref?: import('react').Ref<any> }} VirtualListProps
 * @param {VirtualListProps} props
 */
export function VirtualList(props) {
  useKitStyles('virtuallist', css);
  const { count, renderRow, rowKey, role = 'listbox', label } = props;
  const t = useT();
  const { loading, empty, renderState, className, style, ref, isSelected } = props;
  const { rowOffset = 0, rowClass } = props;
  const [rowHeight, probeRef] = useRowHeight(props.rowHeight);
  const { box, first, view, scrollToIndex } = useWindow({ rowHeight });
  const { active, goTo, onKeyDown } = useRoving({ ...props, rowHeight, view, box, scrollToIndex });
  useImperativeHandle(ref, () => ({ scrollToIndex, element: box.current }), [scrollToIndex, box]);
  const state = loading ? 'loading' : count === 0 ? 'empty' : null;
  const indexes = windowIndexes({ first, view, rowHeight, count, active, overscan: OVERSCAN });
  const rows = Math.max(1, Math.min(props.skeletonRows ?? 6, Math.ceil(view / rowHeight)));
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: keys bubble from the focusable rows
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the role is one of listbox, list or rowgroup, all of which take a label
    <div
      ref={box}
      className={cx('dq-vl', className)}
      style={{ ...SCROLLER, ...style }}
      role={state ? undefined : role}
      aria-label={state ? undefined : label}
      onKeyDown={state ? undefined : onKeyDown}
    >
      <span ref={probeRef} aria-hidden="true" className="dq-vl__probe" style={PROBE} />
      {state ? (
        <ListState
          kind={state}
          rows={rows}
          height={rowHeight}
          custom={renderState}
          text={empty ?? t('common.list.empty.label')}
        />
      ) : (
        <div role="presentation" style={{ ...SPACER, height: count * rowHeight }}>
          {indexes.map((i) => (
            <VirtualRow
              key={rowKey ? rowKey(i) : i}
              {...{ i, role, count, rowHeight, rowOffset, rowClass, active: i === active }}
              onFocusRow={goTo}
              selected={isSelected ? isSelected(i) : role === 'listbox' ? i === active : undefined}
            >
              {renderRow(i, { active: i === active })}
            </VirtualRow>
          ))}
        </div>
      )}
    </div>
  );
}

/** @type {import('react').CSSProperties} */
const PROBE = {
  position: 'absolute',
  visibility: 'hidden',
  pointerEvents: 'none',
  width: 0,
  height: 'max(var(--dq-row-h), var(--dq-hit-min))',
};
