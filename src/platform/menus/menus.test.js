import { describe, expect, it, vi } from 'vitest';
import { CORE_ACTIONS } from '@/platform/keymap/core-shortcuts.js';
import { createKeymap } from '@/platform/keymap/keymap.js';
import { createController, controllerFor } from './controller.js';
import { initialsOf, isStaff, workspaceEntries, workspacesOf } from './model.js';

const two = [
  { id: 'a', name: 'A' },
  { id: 'b', name: 'B' },
];
const entries = (/** @type {Partial<Parameters<typeof workspaceEntries>[0]>} */ o) =>
  workspaceEntries({ staff: true, can: () => false, workspaces: [two[0]], ...o }).map((e) => e.id);

describe('workspace menu entries (ui/shell.md 2.3)', () => {
  it('Settings and Log out always; members need admin.access; Switch needs two workspaces', () => {
    expect(entries({})).toEqual(['settings', 'logout']);
    expect(entries({ can: (a) => a === 'admin.access' })).toEqual([
      'settings',
      'members',
      'logout',
    ]);
    expect(entries({ workspaces: two })).toEqual(['settings', 'switch', 'logout']);
    expect(entries({ can: () => true, workspaces: two })).toEqual([
      'settings',
      'members',
      'switch',
      'logout',
    ]);
  });

  it('the customer layout has no workspace menu', () => {
    expect(entries({ staff: false, can: () => true, workspaces: two })).toEqual([]);
    expect(isStaff('customer')).toBe(false);
    expect(isStaff('guest')).toBe(false);
    expect(isStaff('member')).toBe(true);
    expect(isStaff(null)).toBe(true);
  });

  it('shows the shortcut ids of Settings and Switch workspace, none for Log out', () => {
    const all = workspaceEntries({ staff: true, can: () => true, workspaces: two });
    expect(all.map((e) => [e.id, e.shortcut])).toEqual([
      ['settings', 'nav.settings'],
      ['members', undefined],
      ['switch', 'workspace.switch'],
      ['logout', undefined],
    ]);
  });

  it('reads only well formed workspaces and builds initials', () => {
    expect(workspacesOf([...two, { id: 1 }, null, 'x'])).toEqual(two);
    expect(workspacesOf(undefined)).toEqual([]);
    expect(initialsOf('Ada Lovelace')).toBe('AL');
    expect(initialsOf('member@example.test')).toBe('ME');
    expect(initialsOf('')).toBe('?');
  });
});

describe('keymap entries', () => {
  const byId = Object.fromEntries(CORE_ACTIONS.map((a) => [a.id, a]));

  it('G S and O W are core actions that raise no conflict; Log out has no binding', () => {
    expect(byId['nav.settings'].keys).toEqual(['g s']);
    expect(byId['workspace.switch'].keys).toEqual(['o w']);
    expect(CORE_ACTIONS.some((a) => /logout|sign/i.test(a.id))).toBe(false);
    const keymap = createKeymap({ platform: 'mac' });
    keymap.define([...CORE_ACTIONS, { id: 'x.issues', keys: ['g i'], scope: 'global' }]);
    expect(keymap.allConflicts()).toEqual([]);
    expect(keymap.keysOf('nav.settings')).toEqual(['g s']);
  });

  it('no core binding uses Alt+Shift', () => {
    for (const a of CORE_ACTIONS)
      for (const k of /** @type {string[]} */ (a.keys)) expect(/alt\+shift/i.test(k)).toBe(false);
  });
});

describe('menu controller', () => {
  it('Log out raises the host event straight away when nothing is unsynced (stub queue)', async () => {
    const c = createController();
    const signOut = vi.fn();
    c.configure({ signOut });
    await c.logout();
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(c.getState().logout).toBeNull();
  });

  it('asks first when changes are unsynced: stay keeps the session, discard signs out', async () => {
    const c = createController();
    const signOut = vi.fn();
    const seen = vi.fn();
    c.subscribe(seen);
    c.configure({ signOut, pending: async () => 3 });
    await c.logout();
    expect(c.getState().logout).toBe(3);
    expect(signOut).not.toHaveBeenCalled();
    c.cancelLogout();
    expect(c.getState().logout).toBeNull();
    expect(signOut).not.toHaveBeenCalled();
    await c.logout();
    c.confirmLogout();
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(c.getState().logout).toBeNull();
    expect(seen).toHaveBeenCalled();
  });

  it('a failing queue read does not block Log out', async () => {
    const c = createController();
    const signOut = vi.fn();
    c.configure({
      signOut,
      pending: async () => {
        throw new Error('idb');
      },
    });
    await c.logout();
    expect(signOut).toHaveBeenCalled();
  });

  it('opens and closes the switcher; one controller per keymap', () => {
    const c = createController();
    c.openSwitcher();
    expect(c.getState().switcher).toBe(true);
    c.closeSwitcher();
    expect(c.getState().switcher).toBe(false);
    const k = {};
    expect(controllerFor(k)).toBe(controllerFor(k));
    expect(controllerFor({})).not.toBe(controllerFor(k));
  });
});
