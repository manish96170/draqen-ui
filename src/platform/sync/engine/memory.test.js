import { describe, expect, it } from 'vitest';
import { createMemoryBackend } from './memory.js';

const stores = {
  kv: { keyPath: null },
  rows: { keyPath: 'id', indexes: { kind: { keyPath: 'kind' }, pair: { keyPath: ['kind', 'n'] } } },
  log: { keyPath: 'seq', autoIncrement: true },
};

describe('memory backend', () => {
  it('stores, reads in key order and isolates values from the caller', async () => {
    const b = createMemoryBackend(stores);
    const row = { id: 'b', kind: 'x', n: 2, nested: { a: 1 } };
    await b.tx('rows', 'readwrite', async (o) => {
      await o.put('rows', row);
      await o.put('rows', { id: 'a', kind: 'y', n: 1 });
    });
    row.nested.a = 99;
    const all = await b.tx('rows', 'readonly', (o) => o.getAll('rows'));
    expect(all.map((r) => r.id)).toEqual(['a', 'b']);
    expect(all[1].nested.a).toBe(1);
    expect(await b.tx('rows', 'readonly', (o) => o.get('rows', 'zz'))).toBeUndefined();
  });

  it('queries indexes, ranges and counts', async () => {
    const b = createMemoryBackend(stores);
    await b.tx('rows', 'readwrite', async (o) => {
      for (let i = 0; i < 6; i++)
        await o.put('rows', { id: `r${i}`, kind: i % 2 ? 'odd' : 'even', n: i });
    });
    const read = (/** @type {any} */ opts) =>
      b.tx('rows', 'readonly', (o) => o.getAll('rows', opts));
    expect((await read({ index: 'kind', query: 'odd' })).map((r) => r.n)).toEqual([1, 3, 5]);
    expect((await read({ query: { lower: 'r1', upper: 'r3' } })).length).toBe(3);
    expect(
      (await read({ query: { lower: 'r1', upper: 'r3', lowerOpen: true, upperOpen: true } }))
        .length,
    ).toBe(1);
    expect((await read({ index: 'pair', query: ['even', 2] })).map((r) => r.id)).toEqual(['r2']);
    expect((await read({ count: 2 })).length).toBe(2);
    expect(
      await b.tx('rows', 'readonly', (o) => o.count('rows', { index: 'kind', query: 'even' })),
    ).toBe(3);
    expect(
      await b.tx('rows', 'readonly', (o) => o.getAllKeys('rows', { index: 'kind', query: 'odd' })),
    ).toEqual(['r1', 'r3', 'r5']);
  });

  it('supports out-of-line keys, entries, auto-increment and add conflicts', async () => {
    const b = createMemoryBackend(stores);
    const keys = await b.tx(['kv', 'log'], 'readwrite', async (o) => {
      await o.put('kv', 'v1', 'schema');
      await o.put('kv', { a: 1 }, 'last_sync_id');
      return [await o.add('log', { m: 'a' }), await o.add('log', { m: 'b' })];
    });
    expect(keys).toEqual([1, 2]);
    expect(await b.tx('kv', 'readonly', (o) => o.entries('kv'))).toEqual([
      ['last_sync_id', { a: 1 }],
      ['schema', 'v1'],
    ]);
    await expect(b.tx('log', 'readwrite', (o) => o.add('log', { seq: 1 }))).rejects.toMatchObject({
      code: 'constraint',
    });
    expect((await b.tx('log', 'readonly', (o) => o.getAll('log'))).map((r) => r.seq)).toEqual([
      1, 2,
    ]);
  });

  it('rolls a failed transaction back, including the key generator', async () => {
    const b = createMemoryBackend(stores);
    await b.tx('rows', 'readwrite', (o) => o.put('rows', { id: 'keep' }));
    await expect(
      b.tx(['rows', 'log'], 'readwrite', async (o) => {
        await o.put('rows', { id: 'keep', changed: true });
        await o.put('rows', { id: 'new' });
        await o.add('log', { m: 1 });
        await o.delete('rows', 'keep');
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');
    expect(await b.tx('rows', 'readonly', (o) => o.getAll('rows'))).toEqual([{ id: 'keep' }]);
    expect(await b.tx('log', 'readwrite', (o) => o.add('log', {}))).toBe(1);
  });

  it('refuses writes in a read-only transaction and after close; deletes and clears', async () => {
    const b = createMemoryBackend(stores);
    await b.tx('rows', 'readwrite', async (o) => {
      await o.put('rows', { id: 'a' });
      await o.put('rows', { id: 'b' });
    });
    await expect(b.tx('rows', 'readonly', (o) => o.put('rows', { id: 'c' }))).rejects.toThrow(
      'ReadOnly',
    );
    await b.tx('rows', 'readwrite', (o) => o.delete('rows', 'a'));
    expect(await b.tx('rows', 'readonly', (o) => o.count('rows'))).toBe(1);
    await b.tx('rows', 'readwrite', (o) => o.clear('rows'));
    expect(await b.tx('rows', 'readonly', (o) => o.count('rows'))).toBe(0);
    b.close();
    await expect(b.tx('rows', 'readonly', (o) => o.count('rows'))).rejects.toMatchObject({
      code: 'closed',
    });
  });

  it('serialises overlapping transactions', async () => {
    const b = createMemoryBackend(stores);
    await b.tx('kv', 'readwrite', (o) => o.put('kv', 0, 'n'));
    const bump = () =>
      b.tx('kv', 'readwrite', async (o) => {
        const n = await o.get('kv', 'n');
        await o.put('kv', n + 1, 'n');
      });
    await Promise.all([bump(), bump(), bump()]);
    expect(await b.tx('kv', 'readonly', (o) => o.get('kv', 'n'))).toBe(3);
  });
});
