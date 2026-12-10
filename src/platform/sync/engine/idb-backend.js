// Promise wrapper over IndexedDB: transactions that resolve when they commit, typed errors, and the open
// flow (upgrade, blocked, versionchange). The Database facade in idb.js adds the memory fallback on top.
import { IdbError, classify } from './errors.js';
import { isRange } from './keys.js';
import { upgradeDatabase } from './upgrade.js';

/** @param {IDBRequest} r @returns {Promise<any>} */
const wrap = (r) =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

/** A key stays a key; a plain range object becomes an IDBKeyRange. @param {any} q */
function toQuery(q) {
  if (!isRange(q)) return q;
  const { lower, upper, lowerOpen, upperOpen } = q;
  if (lower !== undefined && upper !== undefined)
    return IDBKeyRange.bound(lower, upper, lowerOpen, upperOpen);
  if (lower !== undefined) return IDBKeyRange.lowerBound(lower, lowerOpen);
  return upper === undefined ? undefined : IDBKeyRange.upperBound(upper, upperOpen);
}

/** @param {IDBTransaction} t @returns {import('./types.js').TxOps} */
export function txOps(t) {
  const st = (/** @type {string} */ s) => t.objectStore(s);
  const src = (/** @type {string} */ s, /** @type {import('./types.js').ReadOpts} */ o = {}) =>
    o.index === undefined ? st(s) : st(s).index(o.index);
  const getAll = (/** @type {string} */ s, /** @type {import('./types.js').ReadOpts} */ o = {}) =>
    wrap(src(s, o).getAll(toQuery(o.query), o.count));
  const getAllKeys = (
    /** @type {string} */ s,
    /** @type {import('./types.js').ReadOpts} */ o = {},
  ) => wrap(src(s, o).getAllKeys(toQuery(o.query), o.count));
  return {
    get: (s, key) => wrap(st(s).get(key)),
    getAll,
    getAllKeys,
    entries: async (s) => {
      const [keys, values] = await Promise.all([getAllKeys(s), getAll(s)]);
      return keys.map((/** @type {any} */ k, /** @type {number} */ i) => [k, values[i]]);
    },
    count: (s, o = {}) => wrap(src(s, o).count(toQuery(o.query))),
    put: (s, v, k) => wrap(st(s).put(v, k)),
    add: (s, v, k) => wrap(st(s).add(v, k)),
    delete: async (s, q) => void (await wrap(st(s).delete(toQuery(q)))),
    clear: async (s) => void (await wrap(st(s).clear())),
  };
}

/**
 * @param {IDBDatabase} db @param {{ names: string | string[], mode: 'readonly' | 'readwrite', durability?: import('./types.js').Durability }} spec
 * @param {(ops: import('./types.js').TxOps) => any} fn
 * @returns {Promise<any>}
 */
function runTx(db, spec, fn) {
  return new Promise((resolve, reject) => {
    /** @type {IDBTransaction} */
    let t;
    try {
      const { names, mode, durability } = spec;
      t = db.transaction(
        names,
        mode,
        durability && durability !== 'default' ? { durability } : undefined,
      );
    } catch (e) {
      reject(classify(e));
      return;
    }
    let completed = false;
    /** @type {any} */
    let value;
    let finished = false;
    const settle = () => completed && finished && resolve(value);
    t.oncomplete = () => ((completed = true), settle());
    t.onabort = () => reject(classify(t.error ?? new DOMException('aborted', 'AbortError')));
    new Promise((ok) => ok(fn(txOps(t)))).then(
      (v) => ((value = v), (finished = true), settle()),
      (e) => {
        reject(classify(e));
        try {
          t.abort();
        } catch {
          /* already finished */
        }
      },
    );
  });
}

/**
 * @typedef {object} OpenHooks
 * @property {IDBFactory} factory
 * @property {() => void} [onBlocked] another connection keeps an older version open
 * @property {(e: { newVersion: number | null }) => void} [onVersionChange] this connection was closed for an upgrade or delete
 * @property {number} [blockedTimeoutMs] give up waiting for a blocked open after this long (0 = wait forever)
 */

/** @param {IDBOpenDBRequest} req @param {import('./schema.js').SchemaDef} schema @param {(e: unknown) => void} fail */
function onUpgrade(req, schema, fail) {
  req.onupgradeneeded = (e) => {
    const tx = /** @type {IDBTransaction} */ (req.transaction);
    try {
      upgradeDatabase(
        { db: req.result, tx, oldVersion: e.oldVersion, newVersion: schema.version },
        schema,
      );
    } catch (err) {
      fail(err);
      tx.abort();
    }
  };
}

/** @param {string} name @param {unknown} cause */
const asUpgradeError = (name, cause) =>
  cause instanceof IdbError ? cause : new IdbError('upgrade', `upgrade of ${name} failed`, cause);

/** @param {string} name @param {import('./schema.js').SchemaDef} schema @param {OpenHooks} hooks @returns {Promise<import('./types.js').Backend>} */
export function openIdbBackend(name, schema, hooks) {
  return new Promise((resolve, reject) => {
    let req;
    try {
      req = hooks.factory.open(name, schema.version);
    } catch (e) {
      reject(classify(e));
      return;
    }
    /** @type {unknown} */
    let upgradeError;
    let abandoned = false;
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let timer;
    onUpgrade(req, schema, (e) => (upgradeError = e));
    req.onblocked = () => {
      hooks.onBlocked?.();
      if (!hooks.blockedTimeoutMs || timer) return;
      timer = setTimeout(
        () => ((abandoned = true), reject(new IdbError('blocked', `open of ${name} is blocked`))),
        hooks.blockedTimeoutMs,
      );
    };
    req.onerror = () => {
      clearTimeout(timer);
      reject(upgradeError ? asUpgradeError(name, upgradeError) : classify(req.error));
    };
    req.onsuccess = () => {
      clearTimeout(timer);
      const db = req.result;
      if (abandoned) return db.close();
      resolve(connect(db, hooks));
    };
  });
}

/** @param {IDBDatabase} db @param {OpenHooks} hooks @returns {import('./types.js').Backend} */
function connect(db, hooks) {
  let closed = false;
  const close = () => {
    closed = true;
    db.close();
  };
  db.onversionchange = (e) => (close(), hooks.onVersionChange?.({ newVersion: e.newVersion }));
  db.onclose = () => (closed = true);
  return {
    kind: 'idb',
    close,
    tx: (names, mode, fn, opts) =>
      closed
        ? Promise.reject(new IdbError('closed', 'database closed'))
        : runTx(db, { names, mode, durability: opts?.durability }, fn),
  };
}
