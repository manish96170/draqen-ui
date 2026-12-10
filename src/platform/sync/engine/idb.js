// IndexedDB wrapper of the sync engine (F26-U10). `openDatabase` returns a Database whose transactions work the
// same on IndexedDB and on the in-memory backend it falls back to (IndexedDB missing or blocked, private mode,
// `storage="memory"`, or a quota error: RULE-23, 8.2.5 item 5). Callers can tell by `db.persistence`.
import { IdbError, classify } from './errors.js';
import { openIdbBackend } from './idb-backend.js';
import { readStores } from './raw-read.js';
import { createMemoryBackend } from './memory.js';
import { Database } from './database.js';

export { Database };

/** @typedef {import('./database.js').DegradedReason} DegradedReason */
/**
 * @typedef {object} OpenOptions
 * @property {IDBFactory} [factory] defaults to `indexedDB`
 * @property {'idb' | 'memory'} [storage] `memory` starts memory-only (embedded `storage="memory"`, N12 b)
 * @property {boolean} [resetOnFailure] on VersionError or a failed upgrade delete the database and start empty (main database; never the queue)
 * @property {number} [blockedTimeoutMs] default 5000; a blocked open past this falls back to memory
 * @property {() => void} [onBlocked]
 * @property {(e: { reason: DegradedReason }) => void} [onDegraded] called when the open itself fell back to memory (later degrades use `db.on('degraded')`)
 */

/** Deletes a database. Resolves when it is gone; a connection that stays open blocks it until the timeout. @param {string} name @param {{ factory?: IDBFactory, blockedTimeoutMs?: number }} [o] */
export function deleteDatabase(name, o = {}) {
  const factory = o.factory ?? globalThis.indexedDB;
  return new Promise((resolve, reject) => {
    if (!factory) return resolve(undefined);
    const req = factory.deleteDatabase(name);
    const timer = o.blockedTimeoutMs
      ? setTimeout(
          () => reject(new IdbError('blocked', `delete of ${name} is blocked`)),
          o.blockedTimeoutMs,
        )
      : undefined;
    req.onsuccess = () => (clearTimeout(timer), resolve(undefined));
    req.onerror = () => (clearTimeout(timer), reject(classify(req.error)));
  });
}

/** @param {IdbError} err */
const mayFallBack = (err) =>
  err.code === 'quota' || err.code === 'unavailable' || err.code === 'blocked';

/** @param {string} name @param {import('./schema.js').SchemaDef} schema @param {OpenOptions & { factory: IDBFactory }} o @param {{ db?: Database }} ref */
function attempt(name, schema, o, ref) {
  return openIdbBackend(name, schema, {
    factory: o.factory,
    onBlocked: o.onBlocked,
    blockedTimeoutMs: o.blockedTimeoutMs ?? 5000,
    onVersionChange: (e) => ref.db?.emit('versionchange', e),
  });
}

/** @typedef {Record<string, [any, any][]>} KeptRows */

/** Puts salvaged rows back. @param {Database} db @param {KeptRows} rows */
async function restore(db, rows) {
  for (const [store, entries] of Object.entries(rows)) {
    const inline = db.schema.stores[store]?.keyPath !== null;
    await db.tx(store, 'readwrite', async (ops) => {
      await Promise.all(entries.map(([k, v]) => ops.put(store, v, inline ? undefined : k)));
    });
  }
}

/** @param {IDBFactory} factory @param {string} name @param {import('./schema.js').SchemaDef} schema @returns {Promise<KeptRows>} */
async function salvage(factory, name, schema) {
  const kept = Array.isArray(schema.protect) ? schema.protect : [];
  return kept.length ? readStores(factory, name, kept) : {};
}

/**
 * Last resort for a VersionError or a failed upgrade of a resettable database: delete it, open it empty and put the
 * salvaged rows of `schema.protect` back. Rejects (the old database stays) when the delete does not finish within
 * `blockedTimeoutMs`; the delete request itself cannot be cancelled and may still complete later.
 * @param {string} name @param {KeptRows} rows @param {OpenOptions & { factory: IDBFactory }} o
 * @param {(reset: boolean) => Promise<Database>} open
 */
async function resetAndOpen(name, rows, o, open) {
  await deleteDatabase(name, { factory: o.factory, blockedTimeoutMs: o.blockedTimeoutMs ?? 5000 });
  const db = await open(true);
  try {
    await restore(db, rows);
  } catch (e) {
    db.close();
    throw e;
  }
  return db;
}

/**
 * Opens (and creates or upgrades) a database. Never rejects for quota, blocked or missing IndexedDB: those give a
 * memory-backed Database with `degraded` set (and `onDegraded` called). A memory-backed Database starts EMPTY and
 * is not durable: the sync layer must read `db.degraded` / `db.persistence` and must not treat an empty queue or
 * empty drafts as "nothing to sync". It rejects with an IdbError for `version` and `upgrade` failures when
 * `resetOnFailure` is off (the queue database must not be wiped silently) and for anything unexpected.
 * With `resetOnFailure` the database is deleted and recreated, keeping the rows of `schema.protect`; if that cannot
 * be done (a delete that stays blocked) the old database is left alone and the result is memory-backed,
 * holding the salvaged rows.
 * @param {string} name @param {import('./schema.js').SchemaDef} schema @param {OpenOptions} [options]
 * @returns {Promise<Database>}
 */
export async function openDatabase(name, schema, options = {}) {
  const factory = options.factory ?? globalThis.indexedDB;
  const memory = (/** @type {DegradedReason} */ degraded) => {
    options.onDegraded?.({ reason: degraded });
    return new Database(name, schema, createMemoryBackend(schema.stores), { degraded });
  };
  if (options.storage === 'memory') return memory('requested');
  if (!factory) return memory('unavailable');
  const ref = /** @type {{ db?: Database }} */ ({});
  const o = { ...options, factory };
  const open = async (/** @type {boolean} */ reset) =>
    (ref.db = new Database(name, schema, await attempt(name, schema, o, ref), { reset }));
  /** @type {KeptRows} */
  let rows = {};
  let err;
  try {
    return await open(false);
  } catch (e) {
    err = classify(e);
  }
  if (options.resetOnFailure && (err.code === 'version' || err.code === 'upgrade')) {
    try {
      rows = await salvage(factory, name, schema);
      return await resetAndOpen(name, rows, o, open);
    } catch (e) {
      err = classify(e);
    }
  }
  if (!mayFallBack(err)) throw err;
  const db = memory(/** @type {DegradedReason} */ (err.code));
  await restore(db, rows);
  return db;
}
