import { describe, expect, it, vi } from 'vitest';
import { createKeymap } from '@/platform/keymap/keymap.js';
import { createMemoryPrefsAdapter } from './prefs-adapters.js';
import { createPrefsClient } from './prefs-client.js';
import { bindShortcutPrefs } from './shortcut-prefs.js';

/** @param {string} key @param {boolean} [ctrlKey] */
const keyEvent = (key, ctrlKey = false) =>
  new KeyboardEvent('keydown', { key, ctrlKey, bubbles: true, cancelable: true });

describe('shortcut preferences binding', () => {
  it('applies loaded and optimistic overrides to real events and restores defaults on disposal', async () => {
    const keymap = createKeymap({ platform: 'win' });
    keymap.define([{ id: 'a', keys: ['Mod+k'] }]);
    const fn = vi.fn();
    keymap.bind('a', fn);
    const client = createPrefsClient(
      createMemoryPrefsAdapter({
        values: { shortcut_overrides: { v: 1, bindings: { a: 'Mod+j' } } },
      }),
      { delay: 0 },
    );
    await client.load();
    const stop = bindShortcutPrefs(client, keymap);
    keymap.handle(keyEvent('k', true));
    expect(fn).not.toHaveBeenCalled();
    keymap.handle(keyEvent('j', true));
    expect(fn).toHaveBeenCalledTimes(1);
    void client.set({ shortcut_overrides: { v: 1, bindings: { a: null } } });
    keymap.handle(keyEvent('j', true));
    expect(fn).toHaveBeenCalledTimes(1);
    stop();
    keymap.handle(keyEvent('k', true));
    expect(fn).toHaveBeenCalledTimes(2);
    client.dispose();
    keymap.dispose();
  });

  it('rechecks the catalogue and ignores a saved collision after an action is added', async () => {
    const keymap = createKeymap({ platform: 'win' });
    keymap.define([{ id: 'a', keys: ['x'] }]);
    const client = createPrefsClient(
      createMemoryPrefsAdapter({ values: { shortcut_overrides: { v: 1, bindings: { a: 'q' } } } }),
    );
    await client.load();
    const stop = bindShortcutPrefs(client, keymap);
    expect(keymap.keysOf('a')).toEqual(['q']);
    keymap.define([{ id: 'b', keys: ['q'] }]);
    expect(keymap.keysOf('a')).toEqual(['x']);
    stop();
    client.dispose();
    keymap.dispose();
  });

  it('keeps the newest optimistic override live through overlapping saves', async () => {
    const keymap = createKeymap({ platform: 'win' });
    keymap.define([{ id: 'a', keys: ['Mod+k'] }]);
    const adapter = createMemoryPrefsAdapter();
    const save = adapter.save;
    let release = /** @type {() => void} */ (() => {});
    const gate = new Promise((resolve) => {
      release = () => resolve(undefined);
    });
    let calls = 0;
    adapter.save = async (body, options) => {
      if (++calls === 1) await gate;
      return save(body, options);
    };
    const client = createPrefsClient(adapter, { delay: 10_000 });
    await client.load();
    const stop = bindShortcutPrefs(client, keymap);
    void client.set({ shortcut_overrides: { v: 1, bindings: { a: 'Mod+j' } } });
    const first = client.flush();
    await Promise.resolve();
    void client.set({ shortcut_overrides: { v: 1, bindings: { a: 'Mod+l' } } });
    const second = client.flush();
    expect(keymap.keysOf('a')).toEqual(['Mod+l']);
    release();
    await Promise.all([first, second]);
    expect(keymap.keysOf('a')).toEqual(['Mod+l']);
    expect(adapter.state.values.shortcut_overrides.bindings.a).toBe('Mod+l');
    stop();
    client.dispose();
    keymap.dispose();
  });

  it('suppresses bare shortcuts when disabled, but leaves modified shortcuts active', async () => {
    const keymap = createKeymap({ platform: 'win' });
    keymap.define([
      { id: 'single', keys: ['x'] },
      { id: 'modified', keys: ['Mod+k'] },
    ]);
    const single = vi.fn();
    const modified = vi.fn();
    keymap.bind('single', single);
    keymap.bind('modified', modified);
    const client = createPrefsClient(createMemoryPrefsAdapter());
    await client.load();
    const stop = bindShortcutPrefs(client, keymap);
    void client.set({ disable_single_key_shortcuts: true });
    keymap.handle(keyEvent('x'));
    keymap.handle(keyEvent('k', true));
    expect(single).not.toHaveBeenCalled();
    expect(modified).toHaveBeenCalledTimes(1);
    expect(keymap.activeKeysOf('single')).toEqual([]);
    stop();
    client.dispose();
    keymap.dispose();
  });
});
