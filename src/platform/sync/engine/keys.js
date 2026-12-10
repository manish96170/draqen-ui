// IndexedDB key ordering for the memory backend: numbers < dates < strings < arrays.
const rank = (/** @type {any} */ k) =>
  typeof k === 'number'
    ? 0
    : k instanceof Date
      ? 1
      : typeof k === 'string'
        ? 2
        : Array.isArray(k)
          ? 3
          : -1;

/** @param {any} a @param {any} b @returns {number} */
export function cmp(a, b) {
  const ra = rank(a);
  const rb = rank(b);
  if (ra < 0 || rb < 0) throw new TypeError('invalid IndexedDB key');
  if (ra !== rb) return ra - rb;
  if (ra === 3) {
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      const c = cmp(a[i], b[i]);
      if (c) return c;
    }
    return a.length - b.length;
  }
  const x = ra === 1 ? a.getTime() : a;
  const y = ra === 1 ? b.getTime() : b;
  return x < y ? -1 : x > y ? 1 : 0;
}

/** @typedef {{ lower?: any, upper?: any, lowerOpen?: boolean, upperOpen?: boolean }} KeyRange */

/** A query is a single key or a plain range object (arrays are keys, not ranges). @param {any} q @returns {q is KeyRange} */
export const isRange = (q) =>
  q !== null && typeof q === 'object' && !Array.isArray(q) && !(q instanceof Date);

/** @param {any} key @param {any} query */
export function inQuery(key, query) {
  if (query === undefined) return true;
  if (!isRange(query)) return cmp(key, query) === 0;
  const { lower, upper } = query;
  if (lower !== undefined && cmp(key, lower) < (query.lowerOpen ? 1 : 0)) return false;
  if (upper !== undefined && cmp(key, upper) > (query.upperOpen ? -1 : 0)) return false;
  return true;
}
