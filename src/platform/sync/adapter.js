// Entity adapter shape (F26 8.3). An adapter tells the engine how one synced type is stored, indexed and searched.
// `defineEntity` validates the definition once, at module load, so a bad adapter fails in tests and not in a worker.

/** @typedef {'full' | 'windowed' | 'ondemand'} Tier */
/** @typedef {{ key: string, multi?: boolean, ordered?: boolean }} IndexSpec */
/** @typedef {{ id: string, [field: string]: any }} Row */
/**
 * @typedef {object} EntityDef
 * @property {string} type change_log `type` and bootstrap entity name, PascalCase
 * @property {string} slice Redux entity slice of store/entities.js that holds the rows
 * @property {string} store IndexedDB store, `e_<type>`
 * @property {Tier} tier `full` always complete, `windowed` by scope policy (8.8), `ondemand` never bulk-synced
 * @property {boolean} [versioned] rows carry `version` used for `expected_version`
 * @property {number} shapeVersion bumped when `normalize` changes the stored row; part of the schema snapshot
 * @property {(raw: any) => string} idOf
 * @property {(raw: any) => Row} normalize API shape to stored row, heavy fields dropped
 * @property {Record<string, string | IndexSpec>} [indexes] in-memory indexes of the worker (none persisted)
 * @property {(row: Row) => string} [search] feeds the local token index
 * @property {Record<string, (row: Row, ctx: any) => any>} [fields] filter AST field resolvers (8.5.1)
 * @property {Record<string, any>} [mutations] per operation request descriptions (queue unit)
 * @property {{ method: string, url: string, max: number }} [batch]
 * @property {(res: any) => any} [fromResponse]
 */
/**
 * @typedef {Readonly<Omit<EntityDef, 'indexes' | 'versioned' | 'fields' | 'mutations'> & {
 *   versioned: boolean,
 *   indexes: Readonly<Record<string, Readonly<IndexSpec>>>,
 *   fields: Readonly<Record<string, (row: Row, ctx: any) => any>>,
 *   mutations: Readonly<Record<string, any>>,
 * }>} Entity
 */

export const TIERS = Object.freeze(['full', 'windowed', 'ondemand']);

/** @param {boolean} ok @param {string} type @param {string} message */
function check(ok, type, message) {
  if (!ok) throw new TypeError(`entity "${type}": ${message}`);
}

/** @param {string} type @param {Record<string, string | IndexSpec>} indexes */
function normalizeIndexes(type, indexes) {
  const out = /** @type {Record<string, Readonly<IndexSpec>>} */ ({});
  for (const [name, spec] of Object.entries(indexes)) {
    const s = typeof spec === 'string' ? { key: spec } : spec;
    check(typeof s?.key === 'string' && s.key !== '', type, `index "${name}" needs a key`);
    out[name] = Object.freeze({ key: s.key, multi: Boolean(s.multi), ordered: Boolean(s.ordered) });
  }
  return Object.freeze(out);
}

/** @param {EntityDef} def */
function validate(def) {
  const { type } = def;
  check(
    typeof type === 'string' && /^[A-Z][A-Za-z0-9]*$/.test(type),
    String(type),
    'type must be PascalCase',
  );
  check(def.store === `e_${type}`, type, `store must be "e_${type}"`);
  check(TIERS.includes(def.tier), type, `tier must be one of ${TIERS.join(', ')}`);
  check(
    Number.isInteger(def.shapeVersion) && def.shapeVersion >= 1,
    type,
    'shapeVersion must be an integer >= 1',
  );
  check(typeof def.slice === 'string' && def.slice !== '', type, 'slice is required');
  for (const fn of /** @type {const} */ (['idOf', 'normalize']))
    check(typeof def[fn] === 'function', type, `${fn} must be a function`);
  check(!def.search || typeof def.search === 'function', type, 'search must be a function');
}

/** @param {EntityDef} def @returns {Entity} */
export function defineEntity(def) {
  validate(def);
  return Object.freeze({
    ...def,
    versioned: Boolean(def.versioned),
    indexes: normalizeIndexes(def.type, def.indexes ?? {}),
    fields: Object.freeze({ ...def.fields }),
    mutations: Object.freeze({ ...def.mutations }),
  });
}
