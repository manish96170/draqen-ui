import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IdbError } from './errors.js';
import { Database, deleteDatabase, openDatabase } from './idb.js';
import { MAIN_SCHEMA, QUEUE_SCHEMA } from './schema.js';

/** @type {IDBFactory} */
let factory;
beforeEach(() => {
  factory = new IDBFactory();
});

const v1 = {
  name: 'main',
  version: 1,
  stores: {
    meta: { keyPath: null },
    e_Team: { keyPath: 'id' },
    e_Label: { keyPath: 'id' },
    notes: { keyPath: 'id', indexes: { kind: { keyPath: 'kind' } } },
  },
};
/** @param {any} schema @param {Record<string, any>} [extra] */
const open = (schema, extra = {}) => openDatabase('t', schema, { factory, ...extra });
describe.each([
  ['indexedDB', {}],
  ['memory', { storage: 'memory' }],
])('Database on %s', (_, extra) => {
  it('round-trips rows, indexes and ranges', async () => {
    const db = await open(MAIN_SCHEMA, extra);
    await db.putMany('e_Team', [{ id: 'b' }, { id: 'a' }]);
    await db.put('meta', { version: 1 }, 'schema');
    await db.put('issue_details', { id: 'i1', accessed_at: 5 });
    await db.put('issue_details', { id: 'i2', accessed_at: 9 });
    expect((await db.getAll('e_Team')).map((r) => r.id)).toEqual(['a', 'b']);
    expect(await db.get('meta', 'schema')).toEqual({ version: 1 });
    expect(await db.getAll('issue_details', { index: 'accessed_at', query: { lower: 6 } })).toEqual(
      [{ id: 'i2', accessed_at: 9 }],
    );
    await db.delete('e_Team', 'a');
    expect(await db.tx('e_Team', 'readonly', (o) => o.count('e_Team'))).toBe(1);
    expect(await db.tx('meta', 'readonly', (o) => o.entries('meta'))).toEqual(
      expect.arrayContaining([['schema', { version: 1 }]]),
    );
  });

  it('commits or rolls back as one transaction', async () => {
    const db = await open(MAIN_SCHEMA, extra);
    await db.put('e_Team', { id: 'keep' });
    await expect(
      db.tx(['e_Team', 'meta'], 'readwrite', async (o) => {
        await o.put('e_Team', { id: 'lost' });
        await o.put('meta', 1, 'last_sync_id');
        throw new Error('apply failed');
      }),
    ).rejects.toThrow('apply failed');
    expect((await db.getAll('e_Team')).map((r) => r.id)).toEqual(['keep']);
    expect(await db.get('meta', 'last_sync_id')).toBeUndefined();
  });

  it('assigns auto-increment keys in the queue database and indexes by [type, entityId]', async () => {
    const db = await open(QUEUE_SCHEMA, extra);
    const a = await db.tx('mutations', 'readwrite', (o) =>
      o.add('mutations', { type: 'Issue', entityId: 'i1', state: 'queued' }),
    );
    const b = await db.tx('mutations', 'readwrite', (o) =>
      o.add('mutations', { type: 'Issue', entityId: 'i2', state: 'sent' }),
    );
    expect(b).toBeGreaterThan(a);
    const hit = await db.getAll('mutations', { index: 'entity', query: ['Issue', 'i2'] });
    expect(hit.map((m) => m.seq)).toEqual([b]);
    await expect(
      db.tx('mutations', 'readwrite', (o) => o.add('mutations', { seq: a })),
    ).rejects.toMatchObject({ code: 'constraint' });
  });
});

describe('open and persistence', () => {
  it('keeps data across reopen and records schema and created_at in meta', async () => {
    const db = await open(MAIN_SCHEMA);
    await db.put('e_Team', { id: 't1' });
    db.close();
    const again = await open(MAIN_SCHEMA);
    expect(again.persistence).toBe('idb');
    expect(again.degraded).toBeNull();
    expect(await again.get('e_Team', 't1')).toEqual({ id: 't1' });
    expect(await again.get('meta', 'schema')).toEqual({ version: MAIN_SCHEMA.version });
    expect(typeof (await again.get('meta', 'created_at'))).toBe('number');
  });

  it('passes the durability option to the transaction', async () => {
    const db = await open(MAIN_SCHEMA);
    await expect(
      db.putMany('e_Team', [{ id: 'a' }], { durability: 'relaxed' }),
    ).resolves.toBeUndefined();
    await expect(
      db.tx('meta', 'readwrite', (o) => o.put('meta', 1, 'x'), { durability: 'strict' }),
    ).resolves.toBe('x');
  });

  it('falls back to memory when IndexedDB is missing, throws SecurityError, or storage="memory"', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const noIdb = await openDatabase('t', MAIN_SCHEMA);
    vi.unstubAllGlobals();
    expect([noIdb.persistence, noIdb.degraded]).toEqual(['memory', 'unavailable']);
    const denied = {
      open() {
        throw new DOMException('denied', 'SecurityError');
      },
    };
    const priv = await openDatabase('t', MAIN_SCHEMA, { factory: /** @type {any} */ (denied) });
    expect([priv.persistence, priv.degraded]).toEqual(['memory', 'unavailable']);
    const forced = await open(MAIN_SCHEMA, { storage: 'memory' });
    expect([forced.persistence, forced.degraded]).toEqual(['memory', 'requested']);
    await forced.put('e_Team', { id: 'x' });
    expect(await forced.get('e_Team', 'x')).toEqual({ id: 'x' });
  });

  it('degrades to memory on a quota error, re-runs the write there and tells listeners once', async () => {
    const db = await open(MAIN_SCHEMA);
    await db.put('e_Team', { id: 'before' });
    const seen = vi.fn();
    db.on('degraded', seen);
    db.backend.tx = () => Promise.reject(new DOMException('full', 'QuotaExceededError'));
    await db.put('e_Team', { id: 'after' });
    expect(db.persistence).toBe('memory');
    expect(db.degraded).toBe('quota');
    expect(seen).toHaveBeenCalledTimes(1);
    expect(await db.getAll('e_Team')).toEqual([{ id: 'after' }]);
    await db.put('e_Team', { id: 'more' });
    expect(seen).toHaveBeenCalledTimes(1);
  });

  it('does not degrade on other errors or on failed reads', async () => {
    const db = await open(MAIN_SCHEMA);
    await expect(
      db.tx('meta', 'readwrite', () => Promise.reject(new Error('mine'))),
    ).rejects.toMatchObject({ code: 'unknown', message: 'mine' });
    expect(db.persistence).toBe('idb');
    await expect(db.get('nope', 1)).rejects.toBeInstanceOf(IdbError);
  });

  it('reports a blocked open, then falls back to memory after the timeout', async () => {
    const holder = await new Promise((resolve) => {
      const r = factory.open('t', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('meta');
      r.onsuccess = () => resolve(r.result);
    });
    const onBlocked = vi.fn();
    const db = await open({ ...v1, version: 2 }, { blockedTimeoutMs: 30, onBlocked });
    expect(onBlocked).toHaveBeenCalled();
    expect([db.persistence, db.degraded]).toEqual(['memory', 'blocked']);
    holder.close();
  });

  it('closes its connection on versionchange so another tab can upgrade', async () => {
    const db = await open(v1);
    const seen = vi.fn();
    db.on('versionchange', seen);
    const next = await open({ ...v1, version: 2 });
    expect(seen).toHaveBeenCalledWith({ newVersion: 2 });
    expect(next.persistence).toBe('idb');
    await expect(db.get('e_Team', 't1')).rejects.toMatchObject({ code: 'closed' });
  });

  it('deleteDatabase removes the data and resolves without IndexedDB', async () => {
    const db = await open(MAIN_SCHEMA);
    await db.put('e_Team', { id: 't1' });
    db.close();
    await deleteDatabase('t', { factory });
    const fresh = await open(MAIN_SCHEMA);
    expect(await fresh.getAll('e_Team')).toEqual([]);
    vi.stubGlobal('indexedDB', undefined);
    await expect(deleteDatabase('t')).resolves.toBeUndefined();
    vi.unstubAllGlobals();
    expect(fresh).toBeInstanceOf(Database);
  });
});
