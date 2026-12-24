import { useRef, useState } from 'react';
import { moveItem } from '@/platform/dnd/index.js';

/** @template T @param {readonly T[]} items @param {number} from @param {number} to @returns {T[]} */
export const reordered = (items, from, to) => [...moveItem(items, from, to)];

/**
 * Index of the row under the pointer, from the vertical midpoints of the direct children of `ul`.
 * @param {HTMLElement} ul @param {number} y clientY
 */
export function dropIndex(ul, y) {
  const rows = [...ul.children];
  const at = rows.findIndex((r) => {
    const b = r.getBoundingClientRect();
    return y < b.top + b.height / 2;
  });
  return at < 0 ? rows.length - 1 : at;
}

/**
 * Pointer drag state for the grip: `onDrag.start/track/end`, `drag` is `{ from, over }` while dragging.
 * @param {(from: number, to: number) => void} onDrop
 */
export function usePointerDrag(onDrop) {
  const ul = useRef(/** @type {HTMLUListElement | null} */ (null));
  const [drag, setDrag] = useState(/** @type {{ from: number, over: number } | null} */ (null));
  const onDrag = {
    start: (/** @type {number} */ from) => setDrag({ from, over: from }),
    track: (/** @type {number} */ y) =>
      setDrag((d) => (d && ul.current ? { ...d, over: dropIndex(ul.current, y) } : d)),
    end: (/** @type {boolean} */ commit) => {
      if (drag && commit && drag.over !== drag.from) onDrop(drag.from, drag.over);
      setDrag(null);
    },
  };
  return { ul, drag, onDrag };
}
