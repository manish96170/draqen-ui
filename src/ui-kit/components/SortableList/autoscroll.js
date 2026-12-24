export const EDGE = 48;
const MAX_SPEED = 18;

/** Nearest scrollable ancestor of `el`, else the document scroller. @param {HTMLElement} el @returns {HTMLElement} */
export function scrollParent(el) {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if (o === 'auto' || o === 'scroll') return p;
  }
  return /** @type {HTMLElement} */ (
    el.ownerDocument.scrollingElement ?? el.ownerDocument.documentElement
  );
}

/**
 * Pixels to scroll per frame for a pointer at `y` inside a band of `box`: 0 away from the edges, ramping up to
 * MAX_SPEED at the edge (design-system 4.4: 48 px band, speed ramps with distance).
 * @param {number} y @param {{ top: number, bottom: number }} box
 */
export function edgeSpeed(y, box) {
  if (y < box.top + EDGE)
    return -Math.ceil((MAX_SPEED * Math.min(EDGE, box.top + EDGE - y)) / EDGE);
  if (y > box.bottom - EDGE)
    return Math.ceil((MAX_SPEED * Math.min(EDGE, y - (box.bottom - EDGE))) / EDGE);
  return 0;
}

/**
 * Row midpoints in scroller content coordinates, measured once per drag (and again on scroll resize), so
 * pointermove is arithmetic only. @param {HTMLElement} list @param {HTMLElement} scroller
 */
export function measureMids(list, scroller) {
  const s = scroller.getBoundingClientRect();
  const top = scroller === scroller.ownerDocument.scrollingElement ? 0 : s.top;
  const mids = [...list.children].map((r) => {
    const b = r.getBoundingClientRect();
    return b.top - top + scroller.scrollTop + b.height / 2;
  });
  return { mids, top };
}

/** Index whose midpoint is below content-y `y`, else the last. @param {number[]} mids @param {number} y */
export const indexAt = (mids, y) => {
  const at = mids.findIndex((m) => y < m);
  return at < 0 ? mids.length - 1 : at;
};

/**
 * Starts a drag session: row midpoints are measured once, the rAF loop scrolls at the edges and calls `onOver`
 * with the slot under the pointer. Returns `{ move(y), stop() }`.
 * @param {HTMLElement} list @param {number} y @param {(over: number) => void} onOver
 */
export function startSession(list, y, onOver) {
  const scroller = scrollParent(list);
  const { mids, top } = measureMids(list, scroller);
  let at = y;
  let frame = 0;
  const retarget = () => onOver(indexAt(mids, at - top + scroller.scrollTop));
  const loop = () => {
    const dy = edgeSpeed(at, scroller.getBoundingClientRect());
    if (dy) {
      scroller.scrollTop += dy;
      retarget();
    }
    frame = requestAnimationFrame(loop);
  };
  frame = requestAnimationFrame(loop);
  return {
    move: (/** @type {number} */ ny) => {
      at = ny;
      retarget();
    },
    stop: () => cancelAnimationFrame(frame),
  };
}
