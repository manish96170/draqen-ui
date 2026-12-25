import { describe, expect, it, vi } from 'vitest';
import { DraqenError } from '@/platform/api/errors.js';
import { createMemoryPrefsAdapter } from './prefs-adapters.js';
import { createPrefsClient } from './prefs-client.js';

const fail = (/** @type {number} */ status, code = 'x') => new DraqenError({ code, status });
/** An adapter whose saves wait until the test releases them, in order. */
function gated(/** @type {ReturnType<typeof createMemoryPrefsAdapter>} */ inner) {
  /** @type {{ body: any, go: (err?: unknown) => void }[]} */
  const calls = [];
  return {
    calls,
    load: inner.load,
    save: (/** @type {any} */ body, /** @type {any} */ o) =>
      new Promise((resolve, reject) =>
        calls.push({
          body,
          go: (err) => (err ? reject(err) : inner.save(body, o).then(resolve, reject)),
        }),
      ),
  };
}
const ready = async (/** @type {any} */ adapter, delay = 0) => {
  const client = createPrefsClient(adapter, { delay });
  await client.load();
  return client;
};
const tick = () => new Promise((r) => setTimeout(r, 0));

describe('prefs client', () => {
  it('loads, applies at once and saves with expected_version and an idempotency key', async () => {
    const mem = createMemoryPrefsAdapter();
    const save = vi.spyOn(mem, 'save');
    const client = await ready(mem);
    expect(client.getSnapshot().status).toBe('ready');
    const done = client.set({ theme: 'dark' });
    expect(client.getSnapshot().effective.theme).toBe('dark');
    expect(client.getSnapshot().pending).toEqual(['theme']);
    expect(await done).toEqual({ ok: true });
    expect(save.mock.calls[0][0]).toEqual({ theme: 'dark', expected_version: 1 });
    expect(save.mock.calls[0][1].idempotencyKey).toMatch(/\S/);
    expect(client.getSnapshot()).toMatchObject({ version: 2, pending: [] });
    expect(client.getSnapshot().sources.theme).toBe('user');
  });

  it('coalesces edits made within the delay into one PATCH', async () => {
    vi.useFakeTimers();
    const mem = createMemoryPrefsAdapter();
    const save = vi.spyOn(mem, 'save');
    const client = await ready(mem, 400);
    void client.set({ theme: 'dark' });
    void client.set({ density: 'comfortable' });
    void client.set({ theme: 'light' });
    await vi.advanceTimersByTimeAsync(399);
    expect(save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0][0]).toMatchObject({ theme: 'light', density: 'comfortable' });
    vi.useRealTimers();
  });

  it('null resets a key to the inherited value', async () => {
    const client = await ready(createMemoryPrefsAdapter({ values: { theme: 'dark' } }));
    await client.set({ theme: null });
    expect(client.getSnapshot().values.theme).toBeNull();
    expect(client.getSnapshot().effective.theme).toBe('system');
  });

  it('refuses locked and invalid keys locally, without a request', async () => {
    const mem = createMemoryPrefsAdapter({ locked: ['density'] });
    const save = vi.spyOn(mem, 'save');
    const client = await ready(mem);
    expect(await client.set({ density: 'comfortable' })).toMatchObject({
      ok: false,
      code: 'setting_locked',
    });
    expect(await client.set({ theme: 'neon' })).toMatchObject({ ok: false, code: 'invalid_value' });
    expect(client.getSnapshot().effective.density).toBe('compact');
    expect(save).not.toHaveBeenCalled();
  });

  it('rolls back on failure and keeps a newer edit of the same key', async () => {
    const g = gated(createMemoryPrefsAdapter());
    const client = await ready(g);
    const events = /** @type {any[]} */ ([]);
    client.on((e) => events.push(e));
    const first = client.set({ theme: 'dark' }, { immediate: true });
    await tick();
    const second = client.set({ theme: 'light' }, { immediate: true });
    expect(client.getSnapshot().effective.theme).toBe('light');
    g.calls[0].go(fail(500));
    await tick();
    expect(client.getSnapshot().effective.theme).toBe('light');
    expect(g.calls).toHaveLength(2);
    g.calls[1].go();
    // the older edit's promise follows the newer one: both end with the value that was saved
    expect(await Promise.all([first, second])).toEqual([{ ok: true }, { ok: true }]);
    expect(g.calls[1].body.theme).toBe('light');
    // the newer edit superseded the failed one: no rollback, no error event
    expect(events.filter((e) => e.type === 'failed')).toHaveLength(0);
  });

  it('puts the failed value back to the saved one and reports key names only', async () => {
    const g = gated(createMemoryPrefsAdapter({ values: { theme: 'dark' } }));
    const client = await ready(g);
    const events = /** @type {any[]} */ ([]);
    client.on((e) => events.push(e));
    const out = client.set({ theme: 'light' }, { immediate: true });
    await tick();
    g.calls[0].go(fail(500));
    expect(await out).toMatchObject({ ok: false, code: 'x' });
    expect(client.getSnapshot().effective.theme).toBe('dark');
    expect(events[0]).toMatchObject({ type: 'failed', keys: ['theme'], patch: { theme: 'light' } });
  });

  it('sends saves one after another', async () => {
    const g = gated(createMemoryPrefsAdapter());
    const client = await ready(g);
    const a = client.set({ theme: 'dark' }, { immediate: true });
    await tick();
    const b = client.set({ density: 'comfortable' }, { immediate: true });
    await tick();
    expect(g.calls).toHaveLength(1);
    g.calls[0].go();
    await a;
    await tick();
    expect(g.calls).toHaveLength(2);
    expect(g.calls[1].body.expected_version).toBe(2);
    g.calls[1].go();
    expect(await b).toEqual({ ok: true });
  });

  it('on a 409 refetches and retries once with the new version', async () => {
    const mem = createMemoryPrefsAdapter();
    const client = await ready(mem);
    mem.state.values.density = 'comfortable';
    mem.state.version = 5;
    const out = await client.set({ theme: 'dark' });
    expect(out).toEqual({ ok: true });
    expect(mem.state.values.theme).toBe('dark');
    expect(client.getSnapshot().values.density).toBe('comfortable');
    expect(client.getSnapshot().version).toBe(6);
  });

  it('a second 409 is a failure, not a loop', async () => {
    const mem = createMemoryPrefsAdapter();
    const client = await ready(mem);
    const save = vi.spyOn(mem, 'save').mockRejectedValue(fail(409, 'conflict'));
    expect(await client.set({ theme: 'dark' })).toMatchObject({ ok: false });
    expect(save).toHaveBeenCalledTimes(2);
    expect(client.getSnapshot().effective.theme).toBe('system');
  });

  it('a key locked meanwhile is dropped after the refetch; the rest still saves', async () => {
    const mem = createMemoryPrefsAdapter();
    const client = await ready(mem);
    mem.state.locked.push('density');
    mem.state.version = 3;
    const events = /** @type {any[]} */ ([]);
    client.on((e) => events.push(e));
    const both = await client.set({ theme: 'dark', density: 'comfortable' });
    expect(both).toMatchObject({ ok: false, code: 'setting_locked' });
    expect(mem.state.values).toEqual({ theme: 'dark' });
    expect(client.getSnapshot().effective.density).toBe('compact');
    expect(events.find((e) => e.code === 'setting_locked').keys).toEqual(['density']);
  });

  it('a failed load is an error state; a newer view is never replaced by an older one', async () => {
    const down = createPrefsClient({
      load: () => Promise.reject(new Error('x')),
      save: () => Promise.reject(new Error('x')),
    });
    expect(await down.load()).toBeNull();
    expect(down.getSnapshot().status).toBe('error');
    expect(await down.set({ theme: 'dark' })).toMatchObject({ code: 'not_loaded' });
  });

  it('unsubscribe stops notifications', async () => {
    const client = await ready(createMemoryPrefsAdapter());
    const fn = vi.fn();
    client.subscribe(fn)();
    await client.set({ theme: 'dark' });
    expect(fn).not.toHaveBeenCalled();
  });

  it('never regresses to an older view returned by a delayed save', async () => {
    const mem = createMemoryPrefsAdapter();
    const old = await mem.load();
    const client = await ready({
      load: mem.load,
      save: async () => ({
        ...old,
        version: 2,
        values: { theme: 'dark' },
        effective: { theme: 'dark' },
      }),
    });
    mem.state.values = { density: 'comfortable' };
    mem.state.version = 9;
    const gate = client.set({ theme: 'dark' }, { immediate: true });
    await client.load();
    await gate;
    expect(client.getSnapshot().version).toBe(9);
    expect(client.getSnapshot().values.density).toBe('comfortable');
  });

  it('a failed batch reports only the keys it still owns, so Try again cannot overwrite newer edits', async () => {
    const g = gated(createMemoryPrefsAdapter());
    const client = await ready(g);
    const events = /** @type {any[]} */ ([]);
    client.on((e) => events.push(e));
    void client.set({ theme: 'dark', density: 'comfortable' }, { immediate: true });
    await tick();
    void client.set({ theme: 'light' }, { immediate: true });
    g.calls[0].go(fail(500));
    await tick();
    const failed = events.find((e) => e.type === 'failed');
    expect(failed.keys).toEqual(['density']);
    expect(failed.patch).toEqual({ density: 'comfortable' });
  });

  it('retry sends only keys whose value is still the one that failed', async () => {
    const mem = createMemoryPrefsAdapter();
    const client = await ready(mem);
    const save = vi.spyOn(mem, 'save');
    const failure = {
      type: /** @type {const} */ ('failed'),
      keys: ['theme', 'density'],
      patch: { theme: 'dark', density: 'comfortable' },
      base: { theme: null, density: null },
    };
    await client.set({ theme: 'light' }); // user moved on after the failure
    save.mockClear();
    expect(await client.retry(failure)).toEqual({ ok: true });
    const body = save.mock.calls[0][0];
    expect(body.density).toBe('comfortable');
    expect(body.theme).toBeUndefined();
  });

  it('reuses the idempotency key when the same body is sent again after a failure', async () => {
    const mem = createMemoryPrefsAdapter();
    const keys = /** @type {string[]} */ ([]);
    let n = 0;
    const client = await ready({
      load: mem.load,
      save: (/** @type {any} */ b, /** @type {any} */ o) => {
        keys.push(o.idempotencyKey);
        return n++ === 0 ? Promise.reject(fail(0, 'network_error')) : mem.save(b, o);
      },
    });
    await client.set({ theme: 'dark' });
    await client.set({ theme: 'dark' });
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
    await client.set({ theme: 'light' });
    expect(keys[2]).not.toBe(keys[1]);
  });

  it('knows whether the adapter persists', async () => {
    expect((await ready(createMemoryPrefsAdapter())).durable).toBe(false);
    expect((await ready({ ...createMemoryPrefsAdapter(), durable: true })).durable).toBe(true);
  });
});
