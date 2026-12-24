import { useCallback, useEffect, useRef, useState } from 'react';

const FALLBACK_ROW = 32;
const FALLBACK_VIEW = 600;

/**
 * Row height in px: the `rowHeight` prop, else `--dq-row-h` (never below `--dq-hit-min`) measured on a probe
 * element and re-read when it resizes (density, text scale, coarse pointer).
 * @param {number | undefined} fixed @returns {[number, import('react').RefCallback<HTMLElement>]}
 */
export function useRowHeight(fixed) {
  const [h, setH] = useState(fixed ?? FALLBACK_ROW);
  const stop = useRef(() => {});
  const ref = useCallback(
    (/** @type {HTMLElement | null} */ el) => {
      stop.current();
      stop.current = () => {};
      if (!el || fixed !== undefined) return;
      const read = () => el.offsetHeight > 0 && setH(el.offsetHeight);
      read();
      if (typeof ResizeObserver === 'undefined') return;
      const ro = new ResizeObserver(read);
      ro.observe(el);
      stop.current = () => ro.disconnect();
    },
    [fixed],
  );
  return [fixed ?? h, ref];
}

/**
 * Windowing state for a fixed-height scroller. Only the first visible row index is React state, so scrolling
 * re-renders once per row boundary; the scroll listener is passive and coalesced to one rAF.
 * @param {{ rowHeight: number }} o
 */
export function useWindow({ rowHeight }) {
  const box = useRef(/** @type {HTMLDivElement | null} */ (null));
  const [first, setFirst] = useState(0);
  const [view, setView] = useState(FALLBACK_VIEW);
  const frame = useRef(0);
  const update = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const f = Math.floor(el.scrollTop / rowHeight);
    setFirst((p) => (p === f ? p : f));
    if (el.clientHeight > 0) setView((p) => (p === el.clientHeight ? p : el.clientHeight));
  }, [rowHeight]);
  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const onScroll = () => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(update);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    ro?.observe(el);
    update();
    return () => {
      cancelAnimationFrame(frame.current);
      el.removeEventListener('scroll', onScroll);
      ro?.disconnect();
    };
  }, [update]);
  const scrollToIndex = useCallback(
    (/** @type {number} */ i) => {
      const el = box.current;
      if (!el) return;
      const top = i * rowHeight;
      const room = el.clientHeight || FALLBACK_VIEW;
      if (top < el.scrollTop) el.scrollTop = top;
      else if (top + rowHeight > el.scrollTop + room) el.scrollTop = top + rowHeight - room;
      update();
    },
    [rowHeight, update],
  );
  return { box, first, view, scrollToIndex };
}
