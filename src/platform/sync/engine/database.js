// The Database facade: transactions and convenience ops over a backend, with the memory degrade of RULE-23.
import { classify, isDegrading } from './errors.js';
import { createMemoryBackend } from './memory.js';

/** @typedef {'quota' | 'unavailable' | 'blocked' | 'requested'} DegradedReason */

export class Database {
  /** @param {string} name @param {import('./schema.js').SchemaDef} schema @param {import('./types.js').Backend} backend @param {{ degraded?: DegradedReason, reset?: boolean }} [state] */
  constructor(name, schema, backend, state = {}) {
    this.name = name;
    this.schema = schema;
    this.backend = backend;
    /**
     * Why this database is memory-backed, or null. Memory-backed databases start EMPTY and lose everything at page
     * close, so an empty queue or drafts store is NOT proof that nothing is waiting to sync: check this first.
     * @type {DegradedReason | null}
     */
    this.degraded = state.degraded ?? null;
    /** True when the database was deleted and recreated empty (VersionError or failed upgrade). */
    this.reset = state.reset ?? false;
    this.listeners = /** @type {Map<string, Set<(e: any) => void>>} */ (new Map());
  }

  /** `'idb'` or `'memory'`. */
  get persistence() {
    return this.backend.kind;
  }

  /** True while writes survive a page reload (IndexedDB backend). Offline writes are not durable when false (S7 D8). */
  get durable() {
    return this.backend.kind === 'idb';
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

  /**
   * Switches to an EMPTY memory backend for the rest of the session (RULE-23). Rows already in IndexedDB are no longer
   * read; the engine's in-memory state is the source of truth from here on, and the failed write is re-run in memory.
   * @param {DegradedReason} reason
   */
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
