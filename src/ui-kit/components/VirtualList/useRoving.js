import { useEffect, useRef, useState } from 'react';
import { inEditor, targetIndex } from './keys.js';

/** Index of the remembered row key (the entity keeps the tab stop when rows move), else `index`. @param {number} index @param {string | null} key @param {number} count @param {((i: number) => string) | undefined} rowKey */
function followKey(index, key, count, rowKey) {
  if (!rowKey || key === null || count === 0) return index;
  const at = Math.min(index, count - 1);
  if (rowKey(at) === key) return at;
  for (let i = 0; i < count; i += 1) if (rowKey(i) === key) return i;
  return at;
}

/**
 * Roving active row: state (controlled or not), arrow/page/home/end keys, and keeping the active row scrolled
 * into view and focused after a key move. Real DOM focus stays on the row, so no `aria-activedescendant`.
 * @param {{ count: number, rowHeight: number, view: number, activeIndex?: number, defaultActiveIndex?: number,
 *   onActiveChange?: (i: number) => void, onRowKeyDown?: (e: import('react').KeyboardEvent, i: number) => void,
 *   rowKey?: (i: number) => string, box: import('react').RefObject<HTMLElement | null>, scrollToIndex: (i: number) => void }} o
 */
export function useRoving(o) {
  const { count, rowHeight, view, box, scrollToIndex, onActiveChange, onRowKeyDown } = o;
  const { rowKey } = o;
  const [own, setOwn] = useState(o.defaultActiveIndex ?? 0);
  const key = useRef(/** @type {string | null} */ (null));
  const index = o.activeIndex ?? followKey(own, key.current, count, rowKey);
  const active = Math.max(0, Math.min(count - 1, index));
  const refocus = useRef(false);
  const goTo = (/** @type {number} */ i) => {
    key.current = rowKey ? rowKey(i) : null;
    setOwn(i);
    onActiveChange?.(i);
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll and focus follow the active row only
  useEffect(() => {
    scrollToIndex(active);
    if (!refocus.current) return;
    refocus.current = false;
    /** @type {HTMLElement | null | undefined} */ (
      box.current?.querySelector(`[data-row="${active}"]`)
    )?.focus({ preventScroll: true });
  }, [active]);
  const onKeyDown = (/** @type {import('react').KeyboardEvent<HTMLElement>} */ e) => {
    if (inEditor(e.target)) return;
    const page = Math.max(1, Math.floor(view / rowHeight) - 1);
    const to = e.altKey || e.ctrlKey || e.metaKey ? null : targetIndex(e.key, active, count, page);
    if (to === null) return onRowKeyDown?.(e, active);
    e.preventDefault();
    refocus.current = true;
    goTo(to);
  };
  return { active, goTo, onKeyDown };
}
