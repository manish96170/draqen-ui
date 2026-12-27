// Validate every index before accepting a match: holes and inherited values fail closed.
/** @param {unknown} values @param {unknown} wanted @returns {boolean} */
export function hasCapability(values, wanted) {
  if (!Array.isArray(values) || typeof wanted !== 'string' || !wanted) return false;
  let found = false;
  for (let i = 0; i < values.length; i++) {
    if (!Object.hasOwn(values, i) || typeof values[i] !== 'string') return false;
    if (values[i] === wanted) found = true;
  }
  return found;
}
