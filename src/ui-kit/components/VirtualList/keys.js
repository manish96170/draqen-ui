/**
 * Target index for a navigation key, or null. `page` is the rows per page.
 * @param {string} key @param {number} active @param {number} count @param {number} page
 * @returns {number | null}
 */
export function targetIndex(key, active, count, page) {
  const map = /** @type {Record<string, number>} */ ({
    ArrowDown: active + 1,
    ArrowUp: active - 1,
    Home: 0,
    End: count - 1,
    PageDown: active + page,
    PageUp: active - page,
  });
  return key in map ? Math.max(0, Math.min(count - 1, map[key])) : null;
}

/** True when the key belongs to a text control inside a row (an inline editor). @param {EventTarget | null} t */
export const inEditor = (t) =>
  t instanceof HTMLElement && Boolean(t.closest('input, textarea, select, [contenteditable]'));

/** Mounted indexes: the visible range plus overscan, and always the active row so focus is never lost. */
export function windowIndexes(
  /** @type {{ first: number, view: number, rowHeight: number, count: number, active: number, overscan: number }} */ w,
) {
  const start = Math.max(0, w.first - w.overscan);
  const end = Math.min(w.count, w.first + Math.ceil(w.view / w.rowHeight) + w.overscan);
  const out = Array.from({ length: Math.max(0, end - start) }, (_, k) => start + k);
  if (w.active < start) out.unshift(w.active);
  else if (w.active >= end) out.push(w.active);
  return out;
}
