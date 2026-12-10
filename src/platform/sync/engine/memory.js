// In-memory backend with the same transaction semantics as the IndexedDB one: used when IndexedDB is
// unavailable (private mode, blocked, CSP) and after a quota error (RULE-23). Single-entry indexes only.
import { IdbError } from './errors.js';
import { cmp, inQuery } from './keys.js';

/** @param {any} k @returns {string} */
const keyId = (k) =>
  Array.isArray(k)
    ? `[${k.map(keyId).join(',')}]`
    : k instanceof Date
      ? `d${+k}`
      : typeof k === 'string'
        ? JSON.stringify(k)
        : `n${k}`;

/** @param {any} value @param {string} path */
const valueAt = (value, path) =>
  path.split('.').reduce((v, p) => (v == null ? undefined : v[p]), value);

/** @param {any} value @param {string | string[]} kp */
function keyOf(value, kp) {
  if (!Array.isArray(kp)) return valueAt(value, kp);
  const parts = kp.map((p) => valueAt(value, p));
  return parts.some((p) => p === undefined) ? undefined : parts;
}

class Table {
  /** @param {import('./schema.js').StoreDef} def */
  constructor(def) {
    this.def = def;
    this.rows = /** @type {Map<string, { key: any, value: any }>} */ (new Map());
    this.seq = 0;
  }

  /** @param {any} value @param {any} key @returns {{ key: any, value: any }} */
  entry(value, key) {
    const { keyPath, autoIncrement } = this.def;
    const copy = structuredClone(value);
    if (keyPath === null) return { key: key ?? ++this.seq, value: copy };
    if (key !== undefined)
      throw new IdbError('unknown', 'DataError: key given for an in-line store');
    let k = keyOf(copy, keyPath);
    if (k === undefined && autoIncrement && typeof keyPath === 'string') {
      k = ++this.seq;
      copy[keyPath] = k;
    }
    if (k === undefined) throw new IdbError('unknown', 'DataError: no key');
    if (typeof k === 'number' && k > this.seq) this.seq = Math.floor(k);
    return { key: k, value: copy };
  }

  /** @param {import('./types.js').ReadOpts} [opts] @returns {{ key: any, value: any }[]} */
  select(opts = {}) {
    const { index, query, count } = opts;
    const ix = index === undefined ? undefined : this.def.indexes?.[index];
    if (index !== undefined && !ix) throw new IdbError('unknown', `NotFoundError: index ${index}`);
    const out = [];
    for (const e of this.rows.values()) {
      const k = ix ? keyOf(e.value, ix.keyPath) : e.key;
      if (k !== undefined && inQuery(k, query)) out.push({ sort: k, ...e });
    }
    out.sort((a, b) => cmp(a.sort, b.sort) || cmp(a.key, b.key));
    return (count ? out.slice(0, count) : out).map(({ key, value }) => ({ key, value }));
  }
}

/** One transaction over the tables; every write records how to undo itself. */
class MemoryTx {
  /** @param {Map<string, Table>} tables @param {boolean} writable */
  constructor(tables, writable) {
    this.tables = tables;
    this.writable = writable;
    this.undo = /** @type {(() => void)[]} */ ([]);
  }

  /** @param {string} name */
  table(name) {
    const t = this.tables.get(name);
    if (!t) throw new IdbError('unknown', `NotFoundError: store ${name}`);
    return t;
  }

  /** @param {string} s @param {{ key: any, value: any }} e */
  write(s, e) {
    if (!this.writable) throw new IdbError('unknown', 'ReadOnlyError');
    const t = this.table(s);
    const id = keyId(e.key);
    const prev = t.rows.get(id);
    this.undo.push(() => (prev ? t.rows.set(id, prev) : t.rows.delete(id)));
    t.rows.set(id, e);
    return e.key;
  }

  /** @param {string} s @param {any} query */
  remove(s, query) {
    if (!this.writable) throw new IdbError('unknown', 'ReadOnlyError');
    const t = this.table(s);
    for (const e of t.select(query === undefined ? {} : { query })) {
      t.rows.delete(keyId(e.key));
      this.undo.push(() => t.rows.set(keyId(e.key), e));
    }
  }

  /** @returns {import('./types.js').TxOps} */
  ops() {
    const tb = (/** @type {string} */ s) => this.table(s);
    return {
      get: async (s, key) => structuredClone(tb(s).select({ query: key })[0]?.value),
      getAll: async (s, o) =>
        tb(s)
          .select(o)
          .map((e) => structuredClone(e.value)),
      getAllKeys: async (s, o) =>
        tb(s)
          .select(o)
          .map((e) => e.key),
      entries: async (s) =>
        tb(s)
          .select()
          .map((e) => [e.key, structuredClone(e.value)]),
      count: async (s, o) => tb(s).select(o).length,
      put: async (s, v, k) => this.write(s, tb(s).entry(v, k)),
      add: async (s, v, k) => {
        const e = tb(s).entry(v, k);
        if (tb(s).rows.has(keyId(e.key))) throw new IdbError('constraint', 'ConstraintError');
        return this.write(s, e);
      },
      delete: async (s, q) => this.remove(s, q),
      clear: async (s) => this.remove(s, undefined),
    };
  }
}

/** @param {Record<string, import('./schema.js').StoreDef>} stores @returns {import('./types.js').Backend} */
export function createMemoryBackend(stores) {
  const tables = new Map(Object.entries(stores).map(([n, d]) => [n, new Table(d)]));
  let chain = /** @type {Promise<unknown>} */ (Promise.resolve());
  let closed = false;

  /** @type {import('./types.js').Backend['tx']} */
  const tx = (_names, mode, fn) => {
    const run = async () => {
      if (closed) throw new IdbError('closed', 'database closed');
      const t = new MemoryTx(tables, mode === 'readwrite');
      const seqs = [...tables.values()].map((x) => x.seq);
      try {
        return await fn(t.ops());
      } catch (e) {
        t.undo.reverse().forEach((u) => u());
        [...tables.values()].forEach((x, i) => (x.seq = seqs[i]));
        throw e;
      }
    };
    const result = chain.then(run, run);
    chain = result.catch(() => {});
    return /** @type {any} */ (result);
  };
  return {
    kind: 'memory',
    tx,
    close() {
      closed = true;
    },
  };
}
