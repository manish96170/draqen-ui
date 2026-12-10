import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildSnapshot, compareWithBase } from './schema-snapshot.mjs';

const committed = () =>
  JSON.parse(fs.readFileSync('src/platform/sync/schema.snapshot.json', 'utf8'));

describe('schema snapshot', () => {
  it('the committed snapshot matches the code (run `npm run schema:snapshot`)', () => {
    expect(committed()).toEqual(buildSnapshot());
  });

  it('lists every store of F26 8.2.1 that exists at launch, plus the queue database', () => {
    const { databases } = buildSnapshot();
    expect(Object.keys(databases.main.stores)).toEqual(
      expect.arrayContaining([
        'meta',
        'e_Notification',
        'e_Issue_seg',
        'e_Issue',
        'issue_details',
        'tombstones',
        'query_cache',
        'drafts',
        'kv',
      ]),
    );
    expect(Object.keys(databases.queue.stores)).toEqual(['blobs', 'mutations']);
    expect(databases.main.stores.e_Issue.indexes).toEqual({});
    expect(databases.queue.stores.mutations.indexes.entity.keyPath).toEqual(['type', 'entityId']);
  });

  const clone = () => structuredClone(buildSnapshot());

  it('passes when nothing changed or when the layout changed together with a version bump', () => {
    const base = clone();
    expect(compareWithBase(base, clone())).toEqual([]);
    const next = clone();
    next.databases.main.stores.extra = { keyPath: 'id', autoIncrement: false, indexes: {} };
    next.databases.main.version += 1;
    expect(compareWithBase(base, next)).toEqual([]);
  });

  it('fails when a store, an index or an adapter shape changed without a bump', () => {
    const base = clone();
    const store = clone();
    store.databases.queue.stores.extra = { keyPath: 'id', autoIncrement: false, indexes: {} };
    expect(compareWithBase(base, store)).toEqual([
      expect.stringContaining('queue: stores, indexes or adapter shapes changed'),
    ]);
    const index = clone();
    index.databases.main.stores.drafts.indexes.more = {
      keyPath: 'x',
      unique: false,
      multiEntry: false,
    };
    expect(compareWithBase(base, index)).toHaveLength(1);
    const shape = clone();
    shape.shapes.Issue = 2;
    expect(compareWithBase(base, shape)).toEqual([expect.stringContaining('main:')]);
  });

  it('fails when a version goes down and ignores databases new in this branch', () => {
    const base = clone();
    const next = clone();
    next.databases.main.version = base.databases.main.version - 1;
    expect(compareWithBase(base, next)).toEqual([expect.stringContaining('version went down')]);
    delete (/** @type {any} */ (base).databases.queue);
    expect(compareWithBase(base, clone())).toEqual([]);
  });
});
