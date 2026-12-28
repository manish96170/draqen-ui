// Pure geometry of the spotlight hole.

/** @typedef {'rect' | 'pill' | 'circle'} TourShape */

/**
 * Fixed-position box (px) around a target rect, grown by `padding`. A circle is the smallest square-based circle
 * that holds the padded rect.
 * @param {{ left: number, top: number, width: number, height: number }} r
 * @param {{ shape?: TourShape, padding?: number }} [o]
 * @returns {{ left: number, top: number, width: number, height: number, radius: string }}
 */
export function holeBox(r, { shape = 'rect', padding = 6 } = {}) {
  const w = r.width + padding * 2;
  const h = r.height + padding * 2;
  if (shape === 'circle') {
    const d = Math.max(w, h);
    return {
      left: r.left + r.width / 2 - d / 2,
      top: r.top + r.height / 2 - d / 2,
      width: d,
      height: d,
      radius: '50%',
    };
  }
  return {
    left: r.left - padding,
    top: r.top - padding,
    width: w,
    height: h,
    radius: shape === 'pill' ? '9999px' : 'var(--dq-radius-md)',
  };
}
