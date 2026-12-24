import { useRef, useState } from 'react';

const THRESHOLD = 4;

/**
 * Pointer drag to nest (no HTML5 drag: it breaks in shadow roots). The drop target is found by arithmetic on the
 * row rectangles. `onDrop(draggedId, targetId)` is called when released over another row.
 * @param {(draggedId: string, targetId: string) => void} onDrop
 */
export function useTreeDrag(onDrop) {
  const [drag, setDrag] = useState(
    /** @type {{ id: string, over: string | null } | null} */ (null),
  );
  const start = useRef(
    /** @type {{ id: string, x: number, y: number, live: boolean } | null} */ (null),
  );
  const rowAt = (/** @type {HTMLElement} */ tree, /** @type {number} */ y) => {
    const hit = [...tree.querySelectorAll('[data-node]')].find((r) => {
      const b = r.getBoundingClientRect();
      return y >= b.top && y < b.bottom;
    });
    return /** @type {HTMLElement | undefined} */ (hit)?.dataset.node ?? null;
  };
  const handlers = (/** @type {string} */ id) => ({
    onPointerDown: (/** @type {import('react').PointerEvent<HTMLElement>} */ e) => {
      if (e.button > 0 || e.target instanceof HTMLButtonElement) return;
      start.current = { id, x: e.clientX, y: e.clientY, live: false };
    },
    onPointerMove: (/** @type {import('react').PointerEvent<HTMLElement>} */ e) => {
      const s = start.current;
      if (!s || s.id !== id) return;
      if (!s.live) {
        if (Math.hypot(e.clientX - s.x, e.clientY - s.y) < THRESHOLD) return;
        s.live = true;
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }
      const tree = /** @type {HTMLElement} */ (e.currentTarget.closest('[role="tree"]'));
      const over = rowAt(tree, e.clientY);
      setDrag({ id, over: over === id ? null : over });
    },
    onPointerUp: () => finish(true),
    onPointerCancel: () => finish(false),
  });
  const finish = (/** @type {boolean} */ commit) => {
    const s = start.current;
    start.current = null;
    if (s?.live && commit && drag?.over) onDrop(s.id, drag.over);
    setDrag(null);
  };
  return { drag, handlers, wasDrag: () => Boolean(start.current?.live) };
}
