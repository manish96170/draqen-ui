import { describe, expect, it } from 'vitest';
import { CORE_ACTIONS } from '@/platform/keymap/core-shortcuts.js';
import { createKeymap } from '@/platform/keymap/keymap.js';
import { buildShortcutHelp } from './shortcut-help-model.js';

const text = /** @type {Record<string, string>} */ ({
  'shell.shortcut.command_menu.label': 'Open command menu',
  'shell.shortcut.help.label': 'Show keyboard shortcuts',
  'shell.menu.workspace.settings': 'Settings',
  'shell.menu.workspace.switch': 'Switch workspace',
  'shell.shortcut.scope.global': 'General',
  'shell.shortcut.scope.dialog': 'Dialogs',
  'a.go': 'Go to alpha',
  'a.zoom': 'Zoom list',
  'a.admin': 'Admin tools',
});
const translate = (/** @type {string} */ k) => text[k] ?? k;

/** @param {'mac' | 'win' | 'linux'} platform */
const make = (platform) => {
  const keymap = createKeymap({ platform });
  keymap.define([
    ...CORE_ACTIONS,
    { id: 'a.go', keys: ['g a'], scope: 'global' },
    { id: 'a.zoom', keys: ['z'], scope: 'issue-list' },
    { id: 'a.unlabelled', keys: ['q'], scope: 'issue-list' },
    { id: 'a.unbound', keys: [], scope: 'global' },
    { id: 'a.admin', keys: ['g x'], scope: 'global' },
  ]);
  return keymap;
};
const describeAction = (/** @type {string} */ id) =>
  /** @type {Record<string, any>} */ ({
    'a.go': { labelKey: 'a.go' },
    'a.zoom': { labelKey: 'a.zoom' },
    'a.admin': { labelKey: 'a.admin', atom: 'workspace.admin' },
  })[id];

describe('buildShortcutHelp', () => {
  it('groups by scope, the global scope first, rows by label', () => {
    const groups = buildShortcutHelp({ keymap: make('win'), translate, describe: describeAction });
    expect(groups.map((g) => [g.scope, g.title])).toEqual([
      ['global', 'General'],
      ['issue-list', 'issue-list'],
    ]);
    expect(groups[0].rows.map((r) => r.label)).toEqual([
      'Admin tools',
      'Go to alpha',
      'Open command menu',
      'Settings',
      'Show keyboard shortcuts',
      'Switch workspace',
    ]);
    expect(groups[1].rows.map((r) => r.label)).toEqual(['a.unlabelled', 'Zoom list']);
  });

  it('shows platform labels: the command key on macOS, Ctrl elsewhere', () => {
    const chords = (/** @type {'mac' | 'win' | 'linux'} */ p) =>
      buildShortcutHelp({ keymap: make(p), translate, describe: describeAction })[0].rows.find(
        (r) => r.id === 'app.command_menu',
      )?.chords;
    expect(chords('mac')).toEqual(['\u2318K']);
    expect(chords('win')).toEqual(['Ctrl+K']);
    expect(chords('linux')).toEqual(['Ctrl+K']);
  });

  it('uses per-platform key arrays', () => {
    const keymap = createKeymap({ platform: 'mac' });
    keymap.define([{ id: 'x', keys: { mac: ['Mod+j'], default: ['Alt+j'] } }]);
    expect(buildShortcutHelp({ keymap, translate })[0].rows[0].chords).toEqual(['\u2318J']);
  });

  it('leaves out unbound actions and actions the user may not run', () => {
    const ids = (/** @type {(atom: string) => boolean} */ can) =>
      buildShortcutHelp({ keymap: make('win'), translate, describe: describeAction, can })
        .flatMap((g) => g.rows)
        .map((r) => r.id);
    expect(ids(() => false)).not.toContain('a.admin');
    expect(ids(() => true)).toContain('a.admin');
    expect(ids(() => true)).not.toContain('a.unbound');
  });

  it('follows user rebinding and unbinding', () => {
    const keymap = make('win');
    keymap.rebind('a.go', ['g b']);
    keymap.rebind('a.zoom', null);
    const rows = buildShortcutHelp({ keymap, translate, describe: describeAction }).flatMap(
      (g) => g.rows,
    );
    expect(rows.find((r) => r.id === 'a.go')?.chords).toEqual(['G B']);
    expect(rows.some((r) => r.id === 'a.zoom')).toBe(false);
  });
});
