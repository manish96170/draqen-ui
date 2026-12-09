// Naming rules shared by defineFeature and the registry. Pure.

const SEG = /^(?:[\w.~-]+|:[A-Za-z_]\w*|\*[A-Za-z_]*)$/;

/** Names that would collide with Object.prototype members when used as map keys. */
export const RESERVED = new Set([
  'constructor',
  'prototype',
  '__proto__',
  'toString',
  'valueOf',
  'toLocaleString',
  'hasOwnProperty',
  'isPrototypeOf',
  'propertyIsEnumerable',
]);
/** camelCase prefix a feature's reducer keys must start with ('issue-list' -> 'issueList'). */
/** @param {string} id */
export const statePrefix = (id) =>
  id
    .replace(/^_/, '')
    .replace(/-(\w)/g, (/** @type {string} */ _, /** @type {string} */ c) => c.toUpperCase());

/** @param {string} path @returns {boolean} */
export function isValidPath(path) {
  if (typeof path !== 'string' || path[0] !== '/') return false;
  const segs = path.split('/').slice(1);
  if (segs.length === 1 && segs[0] === '') return true;
  return segs.every(
    (s, i) => SEG.test(s) && s !== '.' && s !== '..' && (s[0] !== '*' || i === segs.length - 1),
  );
}

/** True when `key` is `<prefix>` or `<prefix>` followed by an uppercase letter or digit. */
/** @param {string} id @param {string} key */
export function ownsKey(id, key) {
  const p = statePrefix(String(id));
  return key.startsWith(p) && (key.length === p.length || /[A-Z0-9]/.test(key[p.length]));
}
