import { useEffect } from 'react';

const EDGE = 20;
const DISTANCE = 48;

/** True when the touch started inside an element that scrolls sideways: the swipe yields to it. @param {PointerEvent} e */
function inHorizontalScroller(e) {
  return e.composedPath().some((n) => {
    if (!(n instanceof HTMLElement) || n.scrollWidth <= n.clientWidth) return false;
    return /auto|scroll/.test(getComputedStyle(n).overflowX);
  });
}

/**
 * Edge swipe (touch only): a drag that starts within 20 px of the inline-start edge of the app and moves
 * inwards by 48 px, mostly sideways, calls `onOpen`. Direction follows the reading direction. The caller must
 * offer a visible button as well (WCAG 2.5.1, 2.5.7).
 * @param {import('react').RefObject<Element | null>} anchor any element inside the app frame
 * @param {() => void} onOpen @param {boolean} enabled
 */
export function useEdgeSwipe(anchor, onOpen, enabled) {
  useEffect(() => {
    const el = enabled ? anchor.current?.closest('[data-dq-shell]') : null;
    if (!el) return undefined;
    /** @type {{ id: number, x: number, y: number, sign: number } | null} */
    let drag = null;
    const down = (/** @type {PointerEvent} */ e) => {
      if (e.pointerType !== 'touch' || !e.isPrimary) return;
      const r = el.getBoundingClientRect();
      const rtl = getComputedStyle(el).direction === 'rtl';
      const gap = rtl ? r.right - e.clientX : e.clientX - r.left;
      if (gap < 0 || gap > EDGE || inHorizontalScroller(e)) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sign: rtl ? -1 : 1 };
    };
    const move = (/** @type {PointerEvent} */ e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = (e.clientX - drag.x) * drag.sign;
      const dy = Math.abs(e.clientY - drag.y);
      if (dy > DISTANCE || dx < -EDGE) drag = null;
      else if (dx >= DISTANCE && dx > 2 * dy) {
        drag = null;
        onOpen();
      }
    };
    const end = () => void (drag = null);
    el.addEventListener('pointerdown', /** @type {EventListener} */ (down));
    el.addEventListener('pointermove', /** @type {EventListener} */ (move));
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    return () => {
      el.removeEventListener('pointerdown', /** @type {EventListener} */ (down));
      el.removeEventListener('pointermove', /** @type {EventListener} */ (move));
      el.removeEventListener('pointerup', end);
      el.removeEventListener('pointercancel', end);
    };
  }, [anchor, onOpen, enabled]);
}
