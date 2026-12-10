import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it, vi } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import { entitiesBatch, entitiesReducer } from '../../store/entities.js';
import { hydrate, hydrateInto } from './hydrate.js';
import { openDatabase } from './idb.js';
import { MAIN_SCHEMA } from './schema.js';

/** @param {number} from @param {number} to @param {Record<string, any>} [extra] */
const rows = (from, to, extra = {}) =>
  Array.from({ length: to - from }, (_, i) => ({ id: `i${from + i}`, _sid: 1, ...extra }));
/** @param {{ storage?: 'idb' | 'memory' }} [extra] */
const open = (extra = {}) =>
  openDatabase('t', MAIN_SCHEMA, { factory: new IDBFactory(), ...extra });

describe.each([
  ['indexedDB', /** @type {{ storage?: 'idb' | 'memory' }} */ ({})],
  ['memory', /** @type {{ storage?: 'idb' | 'memory' }} */ ({ storage: 'memory' })],
])('hydrate on %s', (_, extra) => {
  it('is empty for a new database', async () => {
    const h = await hydrate(await open(extra));
    expect(h.entities.issues).toEqual([]);
    expect(h.entities.teams).toEqual([]);
    expect(h.stale).toEqual([]);
    expect(h.meta).toEqual(
      extra.storage ? {} : { created_at: expect.any(Number), schema: { version: 1 } },
    );
  });

  it('merges segments in chunk order, lets the overlay win and removes tombstoned rows', async () => {
    const db = await open(extra);
    await db.put('e_Issue_seg', rows(0, 3, { title: 'seg' }), 0);
    await db.put('e_Issue_seg', rows(3, 5, { title: 'seg' }), 1);
    await db.put('e_Issue', { id: 'i1', _sid: 5, title: 'edited' });
    await db.put('e_Issue', { id: 'new', _sid: 6 });
    await db.put('tombstones', {
      sid: 3,
      reason: 'deleted',
      at: 1,
      ids: [
        ['Issue', 'i0'],
        ['Issue', 'i4'],
      ],
    });
    await db.put('tombstones', {
      sid: 9,
      reason: 'deleted',
      at: 2,
      ids: [
        ['Issue', 'new'],
        ['Team', 't2'],
      ],
    });
    await db.put('tombstones', { sid: 0, reason: 'deleted', at: 3, ids: [['Issue', 'i2']] });
    await db.putMany('e_Team', [
      { id: 't1', _sid: 1 },
      { id: 't2', _sid: 2 },
    ]);
    await db.put('meta', 42, 'last_sync_id');
    const h = await hydrate(db);
    const issues = Object.fromEntries(h.entities.issues.map((r) => [r.id, r.title ?? null]));
    expect(issues).toEqual({ i1: 'edited', i2: 'seg', i3: 'seg' });
    expect(h.entities.teams.map((t) => t.id)).toEqual(['t1']);
    expect(h.tombstones.get('Issue:new')).toBe(9);
    expect(h.meta.last_sync_id).toBe(42);
    expect(h.persistence).toBe(db.persistence);
  });

  it('restores a row whose sid is higher than its tombstone (RULE-14)', async () => {
    const db = await open(extra);
    await db.put('e_Issue', { id: 'back', _sid: 8 });
    await db.put('tombstones', { sid: 7, at: 1, ids: [['Issue', 'back']] });
    expect((await hydrate(db)).entities.issues).toEqual([{ id: 'back', _sid: 8 }]);
  });

  it('reports the types a breaking upgrade marked stale', async () => {
    const db = await open(extra);
    await db.put('meta', 'stale:Team,Issue', 'bootstrap_state');
    expect((await hydrate(db)).stale).toEqual(['Team', 'Issue']);
  });

  it('applies rows to the Redux store in batches and pauses between them', async () => {
    const db = await open(extra);
    await db.put('e_Issue_seg', rows(0, 5000), 0);
    await db.put('e_Team', { id: 't1' });
    const store = configureStore({ reducer: { entities: entitiesReducer } });
    /** @type {[string, number][][]} */
    const batches = [];
    const pause = vi.fn(async () => {});
    await hydrateInto(
      db,
      (b) => {
        batches.push(Object.entries(b.upserts).map(([k, v]) => [k, v.length]));
        store.dispatch(entitiesBatch(b));
      },
      { batchSize: 2000, pause },
    );
    expect(store.getState().entities.issues.ids).toHaveLength(5000);
    expect(store.getState().entities.teams.ids).toEqual(['t1']);
    expect(batches.filter(([[k]]) => k === 'issues').map(([[, n]]) => n)).toEqual([
      2000, 2000, 1000,
    ]);
    expect(pause).toHaveBeenCalledTimes(2);
  });
});
