// Database names (F26 RULE-1). Segments are percent-encoded, so ':' inside an id cannot forge a name.
/** @param {string} value @param {string} label */
function segment(value, label) {
  if (typeof value !== 'string' || value === '')
    throw new TypeError(`${label} must be a non-empty string`);
  return encodeURIComponent(value);
}

/** @param {number} generation */
function gen(generation) {
  if (!Number.isInteger(generation) || generation < 1)
    throw new RangeError('generation must be >= 1');
  return generation;
}

/** Main database: entities, meta and local caches. @param {string} workspace @param {string} user */
export const dbName = (workspace, user, generation = 1) =>
  `draqen:${segment(workspace, 'workspace')}:${segment(user, 'user')}:g${gen(generation)}`;

/** Queue database: `mutations` and `blobs`, never touched by the eviction ladder (N5 b). */
export const queueDbName = (/** @type {string} */ workspace, /** @type {string} */ user) =>
  `draqen:${segment(workspace, 'workspace')}:${segment(user, 'user')}:q`;
