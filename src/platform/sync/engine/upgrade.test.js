import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { IdbError } from './errors.js';
import { openDatabase } from './idb.js';
import { rewriteRows } from './upgrade.js';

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
/** @param {import('./idb.js').Database} db */
const seed = async (db) => {
  await db.put('e_Team', { id: 't1', name: 'old' });
  await db.put('e_Label', { id: 'l1' });
  await db.put('notes', { id: 'n1', kind: 'a' });
};

describe('upgrades (F26 8.2.2, N18 c)', () => {
  it('adds stores and indexes in place without touching rows', async () => {
    const db = await open(v1);
    await seed(db);
    db.close();
    const v2 = {
      ...v1,
      version: 2,
      stores: {
        ...v1.stores,
        notes: {
          keyPath: 'id',
          indexes: { kind: { keyPath: 'kind' }, by_team: { keyPath: 'team' } },
        },
        e_Status: { keyPath: 'id' },
      },
    };
    const up = await open(v2);
    expect(up.reset).toBe(false);
    expect(await up.get('e_Team', 't1')).toEqual({ id: 't1', name: 'old' });
    expect(await up.getAll('e_Status')).toEqual([]);
    expect(await up.getAll('notes', { index: 'by_team' })).toEqual([]);
    expect(await up.get('meta', 'bootstrap_state')).toBeUndefined();
  });

  it('runs migrations in order over the upgrade transaction (v1 to v3)', async () => {
    (await open(v1).then(async (db) => (await seed(db), db))).close();
    /** @type {number[]} */
    const order = [];
    const next = {
      ...v1,
      version: 3,
      stores: { ...v1.stores, e_Status: { keyPath: 'id' } },
      migrations: {
        2: (/** @type {any} */ ctx) => {
          order.push(2);
          rewriteRows(ctx, 'e_Team', (r) => ({ ...r, name: r.name.toUpperCase() }));
        },
        3: (/** @type {any} */ { tx }) => {
          order.push(3);
          tx.objectStore('e_Status').put({ id: 's1' });
        },
      },
    };
    const db = await open(next);
    expect(order).toEqual([2, 3]);
    expect(await db.get('e_Team', 't1')).toEqual({ id: 't1', name: 'OLD' });
    expect(await db.getAll('e_Status')).toEqual([{ id: 's1' }]);
  });

  it('deletes rows through rewriteRows returning null and keeps rows returning undefined', async () => {
    const db = await open(v1);
    await db.putMany('e_Team', [{ id: 'a' }, { id: 'b' }]);
    db.close();
    const next = {
      ...v1,
      version: 2,
      migrations: {
        2: (/** @type {any} */ ctx) =>
          rewriteRows(ctx, 'e_Team', (r) => (r.id === 'a' ? null : undefined)),
      },
    };
    expect((await (await open(next)).getAll('e_Team')).map((r) => r.id)).toEqual(['b']);
  });

  it('drops a store the schema no longer has and a store whose key layout changed, marking only the latter stale', async () => {
    (await open(v1).then(async (db) => (await seed(db), db))).close();
    const v2 = {
      ...v1,
      version: 2,
      stores: { meta: v1.stores.meta, e_Team: { keyPath: 'uuid' }, notes: v1.stores.notes },
    };
    const db = await open(v2);
    expect([...(await indexedDbStoreNames(db))].sort()).toEqual(['e_Team', 'meta', 'notes']);
    expect(await db.getAll('e_Team')).toEqual([]);
    expect(await db.get('notes', 'n1')).toEqual({ id: 'n1', kind: 'a' });
    expect(await db.get('meta', 'bootstrap_state')).toBe('stale:Team');
    expect(await db.get('meta', 'schema')).toEqual({ version: 2 });
  });

  it('drops an index the schema no longer has', async () => {
    (await open(v1).then(async (db) => (await seed(db), db))).close();
    const db = await open({
      ...v1,
      version: 2,
      stores: { ...v1.stores, notes: { keyPath: 'id' } },
    });
    await expect(db.getAll('notes', { index: 'kind' })).rejects.toBeInstanceOf(IdbError);
    expect(await db.get('notes', 'n1')).toBeTruthy();
  });

  it('deletes and recreates the database when an older bundle meets a newer one (VersionError)', async () => {
    const newer = await open({ ...v1, version: 3 });
    await newer.put('e_Team', { id: 'future' });
    newer.close();
    const db = await open(v1, { resetOnFailure: true });
    expect(db.reset).toBe(true);
    expect(db.persistence).toBe('idb');
    expect(await db.getAll('e_Team')).toEqual([]);
  });

  it('refuses to wipe when resetOnFailure is off (queue database): the VersionError surfaces', async () => {
    (await open({ ...v1, version: 3 })).close();
    await expect(open(v1)).rejects.toMatchObject({ code: 'version' });
  });

  it('resets after a failing migration when allowed, and reports `upgrade` when not', async () => {
    (await open(v1).then(async (db) => (await seed(db), db))).close();
    const broken = {
      ...v1,
      version: 2,
      migrations: {
        2: () => {
          throw new Error('bad migration');
        },
      },
    };
    await expect(open(broken)).rejects.toMatchObject({ code: 'upgrade' });
    const unchanged = await open(v1);
    expect(await unchanged.get('e_Team', 't1')).toBeTruthy();
    unchanged.close();
    const db = await open(broken, { resetOnFailure: true });
    expect(db.reset).toBe(true);
    expect(await db.getAll('e_Team')).toEqual([]);
  });
});

/** Store names of the open database, through the wrapper's own backend. @param {import('./idb.js').Database} db */
async function indexedDbStoreNames(db) {
  const names = Object.keys(db.schema.stores);
  const present = [];
  for (const n of names) {
    try {
      await db.tx(n, 'readonly', (/** @type {any} */ o) => o.count(n));
      present.push(n);
    } catch {
      /* missing */
    }
  }
  return present;
}
