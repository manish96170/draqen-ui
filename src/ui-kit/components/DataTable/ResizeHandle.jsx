import { useRef } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { KEY_STEP, MIN_WIDTH } from './useColumnWidths.js';

/**
 * Column resize handle: a focusable separator (`aria-valuenow` is the width in px). Left and Right arrows resize
 * by 8 px (mirrored in RTL), Home resets to the minimum; Up, Down and End bubble to the header's roving focus; pointer drag uses pointer capture, so it works inside
 * a shadow root. The hit area is `--dq-hit-min` wide with a thin visible line.
 * @param {{ name: string, width: number, min?: number, onResize: (w: number) => void, tabIndex?: number, hctl?: string }} props
 */
export function ResizeHandle({ name, width, min = MIN_WIDTH, onResize, tabIndex = 0, hctl }) {
  const t = useT();
  const drag = useRef(/** @type {{ x: number, w: number, dir: number } | null} */ (null));
  const onKeyDown = (/** @type {import('react').KeyboardEvent<HTMLElement>} */ e) => {
    const rtl = getComputedStyle(e.currentTarget).direction === 'rtl';
    const grow = rtl ? 'ArrowLeft' : 'ArrowRight';
    const shrink = rtl ? 'ArrowRight' : 'ArrowLeft';
    if (e.key === grow) onResize(width + KEY_STEP);
    else if (e.key === shrink) onResize(width - KEY_STEP);
    else if (e.key === 'Home') onResize(min);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  return (
    // biome-ignore lint/a11y/useSemanticElements: a focusable separator is the ARIA window-splitter pattern
    <div
      role="separator"
      tabIndex={tabIndex}
      data-hctl={hctl}
      aria-orientation="vertical"
      aria-label={t('common.table.resize.label', { name })}
      aria-valuenow={width}
      aria-valuemin={min}
      className="dq-table__grip"
      onKeyDown={onKeyDown}
      onPointerDown={(e) => {
        if (e.button > 0) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        const dir = getComputedStyle(e.currentTarget).direction === 'rtl' ? -1 : 1;
        drag.current = { x: e.clientX, w: width, dir };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (d) onResize(d.w + d.dir * (e.clientX - d.x));
      }}
      onPointerUp={() => {
        drag.current = null;
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
    >
      <span className="dq-table__grip-line" aria-hidden="true" />
    </div>
  );
}
