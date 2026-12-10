// IndexedDB wrapper of the sync engine (F26-U10). `openDatabase` returns a Database whose transactions work the
// same on IndexedDB and on the in-memory backend it falls back to (IndexedDB missing or blocked, private mode,
// `storage="memory"`, or a quota error: RULE-23, 8.2.5 item 5). Callers can tell by `db.persistence`.
import { IdbError, classify, isDegrading } from './errors.js';
import { openIdbBackend } from './idb-backend.js';
import { createMemoryBackend } from './memory.js';

/** @typedef {'quota' | 'unavailable' | 'blocked' | 'requested'} DegradedReason */
/**
 * @typedef {object} OpenOptions
 * @property {IDBFactory} [factory] defaults to `indexedDB`
 * @property {'idb' | 'memory'} [storage] `memory` starts memory-only (embedded `storage="memory"`, N12 b)
 * @property {boolean} [resetOnFailure] on VersionError or a failed upgrade delete the database and start empty (main database; never the queue)
 * @property {number} [blockedTimeoutMs] default 5000; a blocked open past this falls back to memory
 * @property {() => void} [onBlocked]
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

export class Database {
  /** @param {string} name @param {import('./schema.js').SchemaDef} schema @param {import('./types.js').Backend} backend @param {{ degraded?: DegradedReason, reset?: boolean }} [state] */
  constructor(name, schema, backend, state = {}) {
    this.name = name;
    this.schema = schema;
    this.backend = backend;
    /** @type {DegradedReason | null} */
    this.degraded = state.degraded ?? null;
    /** True when the database was deleted and recreated empty (VersionError or failed upgrade). */
    this.reset = state.reset ?? false;
    this.listeners = /** @type {Map<string, Set<(e: any) => void>>} */ (new Map());
  }

  get persistence() {
    return this.backend.kind;
  }

  /** Events: `degraded` `{ reason }` (once), `versionchange` `{ newVersion }` (the connection is closed). @param {'degraded' | 'versionchange'} type @param {(e: any) => void} fn */
  on(type, fn) {
    const set = this.listeners.get(type) ?? new Set();
    this.listeners.set(type, set.add(fn));
    return () => set.delete(fn);
  }

  /** @param {string} type @param {unknown} detail */
  emit(type, detail) {
    this.listeners.get(type)?.forEach((fn) => fn(detail));
  }

  /** @param {DegradedReason} reason */
  degrade(reason) {
    if (this.backend.kind === 'memory') return;
    this.backend.close();
    this.backend = createMemoryBackend(this.schema.stores);
    this.degraded = reason;
    this.emit('degraded', { reason });
  }

  /**
   * Runs `fn` in one transaction; resolves with its result once the transaction committed.
   * A quota or unavailable error in a write degrades to memory and runs `fn` once more there, so `fn` must be safe to re-run.
   * @template T
   * @param {string | string[]} stores @param {'readonly' | 'readwrite'} mode
   * @param {(ops: import('./types.js').TxOps) => Promise<T> | T} fn @param {{ durability?: import('./types.js').Durability }} [opts]
   * @returns {Promise<T>}
   */
  async tx(stores, mode, fn, opts) {
    try {
      return await this.backend.tx(stores, mode, fn, opts);
    } catch (e) {
      const err = classify(e);
      if (mode !== 'readwrite' || this.backend.kind !== 'idb' || !isDegrading(err)) throw err;
      this.degrade(/** @type {'quota' | 'unavailable'} */ (err.code));
      return this.backend.tx(stores, mode, fn, opts);
    }
  }

  /** @param {string} store @param {any} key */
  get(store, key) {
    return this.tx(store, 'readonly', (o) => o.get(store, key));
  }

  /** @param {string} store @param {import('./types.js').ReadOpts} [opts] */
  getAll(store, opts) {
    return this.tx(store, 'readonly', (o) => o.getAll(store, opts));
  }

  /** @param {string} store @param {any} value @param {any} [key] */
  put(store, value, key) {
    return this.tx(store, 'readwrite', (o) => o.put(store, value, key));
  }

  /** Writes many values in one transaction. @param {string} store @param {any[]} values @param {{ durability?: import('./types.js').Durability }} [opts] */
  putMany(store, values, opts) {
    return this.tx(
      store,
      'readwrite',
      async (o) => void (await Promise.all(values.map((v) => o.put(store, v)))),
      opts,
    );
  }

  /** @param {string} store @param {any} query key or range */
  delete(store, query) {
    return this.tx(store, 'readwrite', (o) => o.delete(store, query));
  }

  close() {
    this.backend.close();
  }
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

/**
 * Opens (and creates or upgrades) a database. Never rejects for quota, blocked or missing IndexedDB: those give a
 * memory-backed Database with `degraded` set. It rejects with an IdbError for `version` and `upgrade` failures when
 * `resetOnFailure` is off (the queue database must not be wiped silently) and for anything unexpected.
 * @param {string} name @param {import('./schema.js').SchemaDef} schema @param {OpenOptions} [options]
 * @returns {Promise<Database>}
 */
export async function openDatabase(name, schema, options = {}) {
  const factory = options.factory ?? globalThis.indexedDB;
  const memory = (/** @type {DegradedReason} */ degraded) =>
    new Database(name, schema, createMemoryBackend(schema.stores), { degraded });
  if (options.storage === 'memory') return memory('requested');
  if (!factory) return memory('unavailable');
  const ref = /** @type {{ db?: Database }} */ ({});
  const open = async (/** @type {boolean} */ reset) =>
    (ref.db = new Database(
      name,
      schema,
      await attempt(name, schema, { ...options, factory }, ref),
      {
        reset,
      },
    ));
  let err;
  try {
    return await open(false);
  } catch (e) {
    err = classify(e);
  }
  if (options.resetOnFailure && (err.code === 'version' || err.code === 'upgrade')) {
    await deleteDatabase(name, { factory });
    try {
      return await open(true);
    } catch (e) {
      err = classify(e);
    }
  }
  if (mayFallBack(err)) return memory(/** @type {DegradedReason} */ (err.code));
  throw err;
}
