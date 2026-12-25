/** @typedef {{ id: string, title: string, items: { id: string }[] }} BoardColumn */

/** Where card `id` is. @param {BoardColumn[]} columns @param {string} id */
export function locate(columns, id) {
  for (const col of columns) {
    const index = col.items.findIndex((i) => i.id === id);
    if (index >= 0) return { col, index, item: col.items[index] };
  }
  return null;
}

/** @param {number} n @param {number} lo @param {number} hi */
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

/**
 * Column step of a key on a card: `[` and `]` always, arrows only while the card is lifted (Left and Right
 * swap in RTL because columns follow the writing direction). 0 when the key is not a column move.
 * @param {string} key @param {boolean} lifted @param {boolean} rtl @returns {-1 | 0 | 1}
 */
export function columnStep(key, lifted, rtl) {
  if (key === '[') return -1;
  if (key === ']') return 1;
  if (!lifted) return 0;
  if (key === 'ArrowLeft') return rtl ? 1 : -1;
  return key === 'ArrowRight' ? (rtl ? -1 : 1) : 0;
}

/** Whether `el` is laid out right to left (computed direction, else the nearest `dir` attribute). @param {Element} el */
export const isRtl = (el) =>
  getComputedStyle(el).direction === 'rtl' || el.closest('[dir]')?.getAttribute('dir') === 'rtl';
