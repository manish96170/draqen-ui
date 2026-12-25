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
