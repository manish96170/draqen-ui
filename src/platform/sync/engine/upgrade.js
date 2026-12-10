// Version upgrades (F26 8.2.2, N18 c). Additive changes (new stores, new or changed indexes) migrate in place.
// Order inside one upgrade transaction:
//   1. create what is missing (stores, indexes), so migrations can see the new layout;
//   2. run `migrations[v]` for every version in (old, new], in order, over the upgrade transaction;
//   3. drop stores and indexes the schema no longer has, and recreate stores whose key layout changed
//      (never the stores of `schema.protect`: those throw an `upgrade` error, so unsynced data is not lost)
//      incompatibly (a migration that wants to keep such rows recreates the store itself in step 2).
// Dropped entity stores set `meta.bootstrap_state = 'stale:<Type>[,<Type>]'`, so only those types are re-fetched.
import { IdbError } from './errors.js';

const keyEq = (/** @type {any} */ a, /** @type {any} */ b) =>
  JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** @param {IDBObjectStore} store @param {import('./schema.js').StoreDef} def */
const sameStore = (store, def) =>
  keyEq(store.keyPath, def.keyPath) && store.autoIncrement === Boolean(def.autoIncrement);

/** @param {IDBIndex} ix @param {import('./schema.js').IndexDef} def */
const sameIndex = (ix, def) =>
  keyEq(ix.keyPath, def.keyPath) &&
  ix.unique === Boolean(def.unique) &&
  ix.multiEntry === Boolean(def.multiEntry);

/** @param {IDBObjectStore} store @param {string} name @param {import('./schema.js').IndexDef} def */
function ensureIndex(store, name, def) {
  if (store.indexNames.contains(name)) {
    if (sameIndex(store.index(name), def)) return;
    store.deleteIndex(name);
  }
  store.createIndex(name, def.keyPath, { unique: def.unique, multiEntry: def.multiEntry });
}

/** @param {IDBDatabase} db @param {IDBTransaction} tx @param {string} name @param {import('./schema.js').StoreDef} def */
function createStore(db, tx, name, def) {
  const opts = {
    autoIncrement: def.autoIncrement,
    ...(def.keyPath === null ? {} : { keyPath: def.keyPath }),
  };
  const store = db.createObjectStore(name, opts);
  for (const [ix, d] of Object.entries(def.indexes ?? {})) ensureIndex(store, ix, d);
  return tx.objectStore(name);
}

/** Step 1. @param {IDBDatabase} db @param {IDBTransaction} tx @param {Record<string, import('./schema.js').StoreDef>} stores */
function addMissing(db, tx, stores) {
  for (const [name, def] of Object.entries(stores)) {
    if (!db.objectStoreNames.contains(name)) createStore(db, tx, name, def);
    else if (sameStore(tx.objectStore(name), def))
      for (const [ix, d] of Object.entries(def.indexes ?? {}))
        ensureIndex(tx.objectStore(name), ix, d);
  }
}

/** The entity type a store holds, for `stale:<Type>`. @param {string} store */
const typeOf = (store) => /^e_(.+?)(?:_seg)?$/.exec(store)?.[1];

/** @param {import('./schema.js').SchemaDef} schema @param {string} name */
const isProtected = (schema, name) =>
  schema.protect === 'all' || Boolean(schema.protect?.includes(name));

/** Step 3. @param {IDBDatabase} db @param {IDBTransaction} tx @param {import('./schema.js').SchemaDef} schema @returns {string[]} stale types */
function settle(db, tx, schema) {
  const { stores } = schema;
  const stale = new Set();
  for (const name of [...db.objectStoreNames]) {
    const def = stores[name];
    if (def && sameStore(tx.objectStore(name), def)) {
      const store = tx.objectStore(name);
      for (const ix of [...store.indexNames]) if (!def.indexes?.[ix]) store.deleteIndex(ix);
      continue;
    }
    if (isProtected(schema, name))
      throw new IdbError(
        'upgrade',
        `${schema.name}: store "${name}" holds unsynced data and its layout changed (or it was removed) without a migration`,
      );
    db.deleteObjectStore(name);
    if (def) createStore(db, tx, name, def);
    const type = typeOf(name);
    if (def && type) stale.add(type);
  }
  return [...stale];
}

/**
 * Runs inside `onupgradeneeded`; a throw aborts the upgrade (the caller turns it into an `upgrade` error).
 * @param {import('./schema.js').UpgradeContext} ctx @param {import('./schema.js').SchemaDef} schema
 */
export function upgradeDatabase(ctx, schema) {
  const { db, tx, oldVersion, newVersion } = ctx;
  addMissing(db, tx, schema.stores);
  if (oldVersion === 0) schema.onCreate?.(ctx);
  else for (let v = oldVersion + 1; v <= newVersion; v++) schema.migrations?.[v]?.(ctx);
  const stale = settle(db, tx, schema);
  if (!db.objectStoreNames.contains('meta')) return;
  const meta = tx.objectStore('meta');
  meta.put({ version: newVersion }, 'schema');
  if (stale.length) meta.put(`stale:${stale.join(',')}`, 'bootstrap_state');
}

/**
 * Migration helper: rewrites every row of a store. `fn` returns the new row, `undefined` to keep it, `null` to delete it.
 * @param {import('./schema.js').UpgradeContext} ctx @param {string} storeName @param {(row: any) => any} fn
 */
export function rewriteRows({ tx }, storeName, fn) {
  const req = tx.objectStore(storeName).openCursor();
  req.onsuccess = () => {
    const cursor = req.result;
    if (!cursor) return;
    const next = fn(cursor.value);
    if (next === null) cursor.delete();
    else if (next !== undefined) cursor.update(next);
    cursor.continue();
  };
}
