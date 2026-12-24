// Migrations of the main database (F26 8.2.2), keyed by the version they upgrade TO. Pure functions over the upgrade
// transaction, so they run inside `onupgradeneeded`.

/**
 * Types whose store is new in version 2 (adapter registry, U12). `FieldDef` is the old name of `CustomFieldDef`: the
 * upgrade drops `e_FieldDef` (it is no longer in the schema) and the rows come back with the re-fetch. Copying them
 * would race the store drop that ends the upgrade, and metadata is small (8.3), so a re-fetch is the cheap path.
 */
export const V2_STALE_TYPES = Object.freeze([
  'CustomFieldDef',
  'Group',
  'Component',
  'Project',
  'Milestone',
  'Cycle',
  'Release',
  'View',
  'Setting',
  'Prefs',
]);

/** v2. @param {import('./schema.js').UpgradeContext} ctx */
export function toV2({ tx }) {
  tx.objectStore('meta').put(`stale:${V2_STALE_TYPES.join(',')}`, 'bootstrap_state');
}
