import { describe, expect, it, vi } from 'vitest';
import { createLayoutStore } from '@/platform/shell/Sidebar/layout-store.js';
import { createMemoryPrefsAdapter } from './prefs-adapters.js';
import { createPrefsClient } from './prefs-client.js';
import { createPrefsLayoutAdapter } from './prefs-layout-adapter.js';

const layout = (/** @type {string} */ id) => ({ v: 1, sidebar: { collapsed: [id] } });
async function setup(/** @type {any} */ init = undefined) {
  const mem = createMemoryPrefsAdapter(init);
  const client = createPrefsClient(mem, { delay: 0 });
  await client.load();
  const store = createLayoutStore(createPrefsLayoutAdapter(client), { delay: 10 });
  return { mem, client, store };
}

describe('sidebar layout through the prefs client', () => {
  it('preserves a newer layout when an overlapping reset save fails', async () => {
    const { mem, store } = await setup({ values: { shell_layout: layout('old') } });
    const save = mem.save;
    let reject = /** @type {(error: Error) => void} */ (() => {});
    let first = true;
    mem.save = (body, opts) => {
      if (!first) return save(body, opts);
      first = false;
      return new Promise((_, fail) => {
        reject = fail;
      });
    };
    store.set(null);
    const reset = store.flush();
    await vi.waitFor(() => expect(first).toBe(false));
    store.set(/** @type {any} */ (layout('new')));
    const next = store.flush();
    reject(new Error('failed'));
    await Promise.all([reset, next]);
    expect(store.get()).toEqual(layout('new'));
    expect(mem.state.values.shell_layout).toEqual(layout('new'));
  });
  it('persists the customised layout as shell_layout', async () => {
    vi.useFakeTimers();
    const { mem, store } = await setup();
    store.set(/** @type {any} */ (layout('a')));
    await vi.advanceTimersByTimeAsync(20);
    expect(mem.state.values.shell_layout).toEqual(layout('a'));
    store.set(null);
    await vi.advanceTimersByTimeAsync(20);
    expect(mem.state.values.shell_layout).toBeNull();
    vi.useRealTimers();
  });

  it('starts from the saved layout and rolls back when the save is refused', async () => {
    vi.useFakeTimers();
    const { store, client } = await setup({ values: { shell_layout: layout('a') } });
    const fresh = createLayoutStore(createPrefsLayoutAdapter(client), { delay: 10 });
    expect(fresh.get()).toEqual(layout('a'));
    const errors = /** @type {unknown[]} */ ([]);
    const bad = createLayoutStore(createPrefsLayoutAdapter(client), {
      delay: 10,
      onError: (e) => errors.push(e),
    });
    vi.spyOn(client, 'set').mockResolvedValue({ ok: false, code: 'setting_locked' });
    bad.set(/** @type {any} */ (layout('b')));
    expect(bad.get()).toEqual(layout('b'));
    await vi.advanceTimersByTimeAsync(20);
    expect(bad.get()).toEqual(layout('a'));
    expect(errors).toHaveLength(1);
    expect(store.get()).toEqual(layout('a'));
    vi.useRealTimers();
  });

  it('takes a layout that arrives later only while it has no edit of its own', async () => {
    vi.useFakeTimers();
    const { mem, client, store } = await setup();
    mem.state.values.shell_layout = layout('z');
    mem.state.version = 9;
    await client.load();
    expect(store.get()).toEqual(layout('z'));
    store.set(/** @type {any} */ (layout('mine')));
    mem.state.values.shell_layout = layout('other');
    mem.state.version = 10;
    await client.load();
    expect(store.get()).toEqual(layout('mine'));
    vi.useRealTimers();
  });
});

describe('layout store reconciliation and errors', () => {
  it('adopts a value pushed during a save once the save settles, unless a newer edit exists', async () => {
    let release = () => {};
    /** @type {any} */ let value = null;
    const subs = new Set(/** @type {(() => void)[]} */ ([]));
    const store = createLayoutStore(
      {
        get: () => value,
        subscribe: (fn) => (subs.add(fn), () => subs.delete(fn)),
        set: () => new Promise((r) => (release = () => r(undefined))),
      },
      { delay: 0 },
    );
    store.set(/** @type {any} */ (layout('mine')));
    const flushed = store.flush();
    await new Promise((r) => setTimeout(r, 5));
    value = layout('server-normalised');
    subs.forEach((f) => f());
    expect(store.get()).toEqual(layout('mine'));
    release();
    await flushed;
    expect(store.get()).toEqual(layout('server-normalised'));
  });

  it('exposes a rolled-back save failure as an error state that the next edit clears', async () => {
    const store = createLayoutStore(
      { get: () => null, set: () => Promise.reject(new Error('x')) },
      { delay: 0 },
    );
    store.set(/** @type {any} */ (layout('a')));
    await store.flush();
    expect(store.get()).toBeNull();
    expect(store.getError()).toBe(true);
    store.set(/** @type {any} */ (layout('b')));
    expect(store.getError()).toBe(false);
  });
});
