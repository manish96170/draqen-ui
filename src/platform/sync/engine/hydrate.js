// Hydrate (F26 8.2.5 item 1): read the whole local database once, merge segments, overlay and tombstones, and
// hand the rows to the store in small batches (one `entitiesBatch` per batch, RULE-10).
import { ENTITY_STORES, ISSUE_OVERLAY_STORE, ISSUE_SEGMENT_STORE } from './schema.js';

/** @typedef {{ id: string, [field: string]: any }} Row */
/**
 * @typedef {object} Hydrated
 * @property {Record<string, any>} meta every `meta` record by key
 * @property {Record<string, Row[]>} entities rows by entity key (`teams`, `issues`, ...), tombstoned rows removed
 * @property {Map<string, number>} tombstones `<Type>:<id>` to the highest tombstone `sid` (RULE-14)
 * @property {string[]} stale entity types whose rows must be re-fetched (`meta.bootstrap_state = 'stale:...'`)
 * @property {'idb' | 'memory'} persistence
 * @property {string | null} degraded why persistence is memory-only (`db.degraded`); an empty result is then not proof of an empty server state
 * @property {number} ms
 */

const STORES = [
  'meta',
  ...Object.values(ENTITY_STORES),
  ISSUE_SEGMENT_STORE,
  ISSUE_OVERLAY_STORE,
  'tombstones',
];

/** @param {Row[]} packets @returns {Map<string, number>} */
function tombstoneMap(packets) {
  const map = new Map();
  for (const p of packets)
    for (const [type, id] of p.ids ?? [])
      map.set(`${type}:${id}`, Math.max(map.get(`${type}:${id}`) ?? 0, p.sid ?? 0));
  return map;
}

/** Drops rows deleted by a tombstone that is not older than the row. @param {string} type @param {Row[]} rows @param {Map<string, number>} tombs */
function alive(type, rows, tombs) {
  return tombs.size === 0
    ? rows
    : rows.filter((r) => (tombs.get(`${type}:${r.id}`) ?? -1) < (r._sid ?? 0));
}

/** Segments in chunk order, then the overlay on top: a row in the overlay wins over the segment row. @param {any[]} segments @param {Row[]} overlay */
function mergeIssues(segments, overlay) {
  /** @type {Map<string, Row>} */
  const byId = new Map();
  for (const seg of segments) if (Array.isArray(seg)) for (const r of seg) byId.set(r.id, r);
  for (const r of overlay) byId.set(r.id, r);
  return [...byId.values()];
}

/** @param {any} state @returns {string[]} */
function staleTypes(state) {
  return typeof state === 'string' && state.startsWith('stale:')
    ? state.slice(6).split(',').filter(Boolean)
    : [];
}

/** Reads and merges everything in one read-only transaction. @param {import('./idb.js').Database} db @returns {Promise<Hydrated>} */
export async function hydrate(db) {
  const t0 = performance.now();
  const stores = Object.entries(ENTITY_STORES);
  const read = await db.tx(STORES, 'readonly', async (o) => {
    const [meta, segments, overlay, packets, ...lists] = await Promise.all([
      o.entries('meta'),
      o.getAll(ISSUE_SEGMENT_STORE),
      o.getAll(ISSUE_OVERLAY_STORE),
      o.getAll('tombstones'),
      ...stores.map(([, store]) => o.getAll(store)),
    ]);
    return { meta, segments, overlay, packets, lists };
  });
  const tombstones = tombstoneMap(read.packets);
  const entities = /** @type {Record<string, Row[]>} */ ({});
  stores.forEach(
    ([key, store], i) => (entities[key] = alive(store.slice(2), read.lists[i], tombstones)),
  );
  entities.issues = alive('Issue', mergeIssues(read.segments, read.overlay), tombstones);
  const meta = Object.fromEntries(read.meta);
  return {
    meta,
    entities,
    tombstones,
    stale: staleTypes(meta.bootstrap_state),
    persistence: db.persistence,
    degraded: db.degraded,
    ms: performance.now() - t0,
  };
}

/**
 * Hydrates and applies the rows in batches of `batchSize` rows per call of `apply` (default 2,000, so a thousand
 * rows cost one reducer pass); `pause` runs between batches to yield to the browser.
 * @param {import('./idb.js').Database} db
 * @param {(batch: { upserts: Record<string, Row[]> }) => void} apply for example `(b) => store.dispatch(entitiesBatch(b))`
 * @param {{ batchSize?: number, pause?: () => Promise<void> }} [opts]
 * @returns {Promise<Hydrated>}
 */
export async function hydrateInto(db, apply, opts = {}) {
  const { batchSize = 2000, pause } = opts;
  const result = await hydrate(db);
  for (const [key, rows] of Object.entries(result.entities)) {
    for (let i = 0; i < rows.length; i += batchSize) {
      apply({ upserts: { [key]: rows.slice(i, i + batchSize) } });
      if (pause && i + batchSize < rows.length) await pause();
    }
  }
  return result;
}
