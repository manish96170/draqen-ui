import { describe, expect, it, vi } from 'vitest';
import { createKeymap } from '@/platform/keymap/keymap.js';
import { parseShortcutImport, resolveSavedOverrides } from '@/platform/keymap/saved-overrides.js';
import { shortcutGroups } from './page/shortcut-groups.js';
import { createMemoryPrefsAdapter } from './prefs-adapters.js';
import { createPrefsClient } from './prefs-client.js';
import { bindShortcutPrefs } from './shortcut-prefs.js';
import context from '../../../locales/en/_context/prefs-shortcuts.json';

describe('PR 53 review regressions', () => {
  it('rejects focus/navigation and browser-reserved keys on import', () => {
    const actions = [{ id: 'a', keys: ['x'], scope: 'global' }];
    for (const chord of [
      'Tab',
      'Escape',
      'ArrowDown',
      'Home',
      'Mod+Shift+N',
      'Mod+Shift+T',
      'Mod+Delete',
      'Alt+ArrowLeft',
      'Mod+Shift+V',
    ]) {
      expect(
        parseShortcutImport(JSON.stringify({ v: 1, bindings: { a: chord } }), actions, 'win').ok,
      ).toBe(false);
    }
  });

  it('rejects OS and browser reservations across platforms but keeps the documented leader', () => {
    const importOne = (
      /** @type {string} */ chord,
      /** @type {'mac' | 'win' | 'linux'} */ platform,
      /** @type {string} */ scope = 'global',
    ) =>
      parseShortcutImport(
        JSON.stringify({ v: 1, bindings: { a: chord } }),
        [{ id: 'a', keys: ['g i'], scope }],
        platform,
      );
    expect(importOne('Mod+Tab', 'win', 'list').ok).toBe(false);
    expect(importOne('Tab', 'win', 'list').ok).toBe(false);
    expect(importOne('Escape', 'win', 'dialog').ok).toBe(false);
    expect(importOne('Ctrl+Alt+z', 'linux').ok).toBe(false);
    expect(importOne('Alt+e', 'mac', 'editor').ok).toBe(false);
    expect(importOne('Mod+Shift+Space x', 'mac', 'editor').ok).toBe(true);
    expect(importOne('Mod+Enter', 'win').ok).toBe(true);
  });

  it('rejects macOS paragraph navigation when an action is allowed in editors', () => {
    const action = { id: 'a', keys: ['g i'], scope: 'global', allowInEditor: true };
    const json = JSON.stringify({ v: 1, bindings: { a: 'Alt+ArrowUp' } });
    expect(parseShortcutImport(json, [action], 'mac').ok).toBe(false);
  });

  it('identifies the browser reserving a rejected import', () => {
    const result = parseShortcutImport(
      JSON.stringify({ v: 1, bindings: { a: 'Mod+Shift+N' } }),
      [{ id: 'a', keys: ['x'] }],
      'win',
    );
    expect(result).toMatchObject({ ok: false, reserved: expect.stringContaining('Chrome') });
  });

  it('ignores previously saved reserved keys instead of capturing navigation', () => {
    const actions = [{ id: 'a', keys: ['g i'], scope: 'global' }];
    expect(resolveSavedOverrides(actions, { platform: 'win', bindings: { a: 'Tab' } })).toEqual({
      overrides: {},
      ignored: ['a'],
    });
  });

  it('does not intercept an overridden bare key typed into an input even for allowInEditor actions', () => {
    const km = createKeymap({ platform: 'win' });
    km.define([{ id: 'app.command_menu', keys: ['Mod+k'], allowInEditor: true }]);
    km.setOverrides({ 'app.command_menu': ['a'] });
    const invoked = vi.fn();
    km.bind('app.command_menu', invoked);
    const root = document.createElement('div');
    root.addEventListener('keydown', (e) => km.handle(e), true);
    const fields = ['input', 'textarea', 'select', 'div'].map((tag) =>
      root.appendChild(document.createElement(tag)),
    );
    Object.defineProperty(fields[3], 'isContentEditable', { value: true });
    for (const field of fields) {
      const event = new KeyboardEvent('keydown', {
        key: 'a',
        bubbles: true,
        cancelable: true,
        composed: true,
      });
      field.dispatchEvent(event);
      expect(invoked).not.toHaveBeenCalled();
      expect(event.defaultPrevented).toBe(false);
    }
    km.dispose();
  });

  it('an obsolete binding and its disposal cannot overwrite the newer session', async () => {
    const km = createKeymap({ platform: 'win' });
    km.define([{ id: 'a', keys: ['Mod+k'] }]);
    const old = createPrefsClient(
      createMemoryPrefsAdapter({ values: { shortcut_overrides: { v: 1, bindings: { a: 'x' } } } }),
    );
    const next = createPrefsClient(
      createMemoryPrefsAdapter({ values: { shortcut_overrides: { v: 1, bindings: { a: 'y' } } } }),
    );
    await old.load();
    await next.load();
    const stopOld = bindShortcutPrefs(old, km);
    const stopNew = bindShortcutPrefs(next, km);
    void old.set({ shortcut_overrides: { v: 1, bindings: { a: 'z' } } });
    expect(km.keysOf('a')).toEqual(['y']);
    stopOld();
    expect(km.keysOf('a')).toEqual(['y']);
    stopNew();
    old.dispose();
    next.dispose();
    km.dispose();
  });

  it('humanises unlabelled feature action ids', () => {
    const km = createKeymap();
    km.define([{ id: 'project.create_issue', keys: ['x'] }]);
    expect(shortcutGroups(km, (key) => key, '')[0].rows[0].label).toBe('Project create issue');
    km.dispose();
  });

  it('uses context records with named placeholder documentation', () => {
    expect(
      Object.values(context).every(
        (entry) => typeof entry === 'object' && entry && 'note' in entry,
      ),
    ).toBe(true);
    expect(/** @type {any} */ (context['prefs.shortcuts.conflict']).args.action).toBeTruthy();
  });
});
