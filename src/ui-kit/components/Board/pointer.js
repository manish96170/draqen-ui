import { useCallback, useEffect, useRef, useState } from 'react';

const THRESHOLD = 4;

/** Column rects and the vertical midpoints of its cards (without `skip`), measured once per drag. @param {ParentNode} root @param {string} skip */
function measure(root, skip) {
  return [...root.querySelectorAll('[data-column-id]')].map((col) => {
    const r = col.getBoundingClientRect();
    const mids = [...col.querySelectorAll('[data-card-id]')]
      .filter((li) => /** @type {HTMLElement} */ (li).dataset.cardId !== skip)
      .map((li) => {
        const b = li.getBoundingClientRect();
        return b.top + b.height / 2;
      });
    return {
      id: /** @type {HTMLElement} */ (col).dataset.columnId ?? '',
      left: r.left,
      right: r.right,
      mids,
    };
  });
}

/** Distance from x to the column's horizontal extent (0 inside). @param {{ left: number, right: number }} c @param {number} x */
const gapTo = (c, x) => (x < c.left ? c.left - x : Math.max(0, x - c.right));

/** Column nearest to x and the insert index for y. @param {ReturnType<typeof measure>} cols @param {number} x @param {number} y */
function hit(cols, x, y) {
  const best = cols.reduce((a, c) => (gapTo(c, x) < gapTo(a, x) ? c : a), cols[0]);
  return best ? { columnId: best.id, index: best.mids.filter((m) => m < y).length } : null;
}

/** A drag candidate for a primary-button, non-touch press that is not on a control. @param {string} id @param {PointerEvent} e */
function begin(id, e) {
  const control = /** @type {Element} */ (e.target).closest('button, a, input, textarea, select');
  if (e.button !== 0 || e.pointerType === 'touch' || control) return null;
  return { id, pid: e.pointerId, x: e.clientX, y: e.clientY, active: false, over: null };
}

/**
 * Advances the drag `d` for a pointer move: activates after THRESHOLD px (measuring once, capturing the pointer)
 * and returns the new drop target when it changed, else null.
 * @param {any} d @param {PointerEvent & { currentTarget: HTMLElement }} e @param {ParentNode | null} root
 */
function advance(d, e, root) {
  if (!d || d.pid !== e.pointerId || !root) return null;
  if (!d.active) {
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < THRESHOLD) return null;
    d.active = true;
    d.cols = measure(root, d.id);
  }
  const over = hit(d.cols, e.clientX, e.clientY);
  if (over?.columnId === d.over?.columnId && over?.index === d.over?.index) return null;
  d.over = over;
  return over;
}

/** Scrolling moves the cached targets: measure again while a drag is active. @param {import('react').RefObject<HTMLElement | null>} root @param {import('react').RefObject<any>} s */
function useRemeasureOnScroll(root, s) {
  useEffect(() => {
    const el = root.current;
    const again = () => {
      if (s.current?.active && el) s.current.cols = measure(el, s.current.id);
    };
    el?.addEventListener('scroll', again, { capture: true, passive: true });
    return () => el?.removeEventListener('scroll', again, { capture: true });
  }, [root, s]);
}

/**
 * Pointer drag of cards between and within columns (mouse and pen; touch scrolls and uses the card's actions menu).
 * Captures the pointer on pointerdown, starts after 4 px of movement, measures rects once (again on scroll), then
 * hit-tests by arithmetic. `pointerProps(id)` goes on the card; `drag` is `{ id, over: { columnId, index } }` while dragging.
 * @param {import('react').RefObject<HTMLElement | null>} root
 * @param {(id: string, columnId: string, index: number) => void} onDrop
 */
export function useBoardPointer(root, onDrop) {
  const [drag, setDrag] = useState(
    /** @type {{ id: string, over: { columnId: string, index: number } | null } | null} */ (null),
  );
  const s = useRef(/** @type {any} */ (null));
  const suppress = useRef(false);
  const end = useCallback(
    (/** @type {boolean} */ commit) => {
      const d = s.current;
      s.current = null;
      if (!d?.active) return;
      suppress.current = true;
      setTimeout(() => {
        suppress.current = false;
      }, 0);
      setDrag(null);
      if (commit && d.over) onDrop(d.id, d.over.columnId, d.over.index);
    },
    [onDrop],
  );
  useEffect(() => () => void (s.current = null), []);
  useRemeasureOnScroll(root, s);
  const move = (/** @type {PointerEvent & { currentTarget: HTMLElement }} */ e) => {
    const next = advance(s.current, e, root.current);
    if (next) setDrag({ id: s.current.id, over: next });
  };
  const pointerProps = (/** @type {string} */ id) => ({
    onPointerDown: (/** @type {any} */ e) => {
      s.current = begin(id, e.nativeEvent) ?? s.current;
      if (s.current?.id === id) e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove: move,
    onPointerUp: () => end(true),
    onPointerCancel: () => end(false),
    onClickCapture: (/** @type {import('react').SyntheticEvent} */ e) => {
      if (!suppress.current) return;
      e.stopPropagation();
      e.preventDefault();
    },
  });
  return {
    drag,
    pointerProps,
    cancel: () => end(false),
    dragging: () => Boolean(s.current?.active),
  };
}
