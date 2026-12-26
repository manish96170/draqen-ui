// What the menus list, as data (ui/shell.md 2.3). Pure, no React, so the rules are testable without a DOM.

export const ADMIN_ATOM = 'admin.access';
export { SETTINGS_PATH, PREFERENCES_PATH } from '@/platform/router/paths.js';
export const PROFILE_PATH = '/preferences/account';
export const MEMBERS_PATH = '/admin/members';
export const THEMES = /** @type {const} */ (['system', 'light', 'dark', 'high-contrast']);

/** Customers and guests get the reduced layout: no workspace menu or Profile. @param {string | null | undefined} memberType */
export const isStaff = (memberType) => memberType !== 'customer' && memberType !== 'guest';

/** @typedef {{ id: string, name: string }} WorkspaceRef */

/**
 * Entries of the workspace menu, in order. Switch workspace needs two or more workspaces.
 * @param {{ staff: boolean, can: (atom: string) => boolean, workspaces: readonly WorkspaceRef[] }} o
 * @returns {{ id: 'settings' | 'members' | 'switch' | 'logout', labelKey: string, shortcut?: string }[]}
 */
export function workspaceEntries({ staff, can, workspaces }) {
  if (!staff) return [];
  return [
    {
      id: /** @type {const} */ ('settings'),
      labelKey: 'shell.menu.workspace.settings',
      shortcut: 'nav.settings',
    },
    ...(can(ADMIN_ATOM)
      ? [{ id: /** @type {const} */ ('members'), labelKey: 'shell.menu.workspace.members' }]
      : []),
    ...(workspaces.length >= 2
      ? [
          {
            id: /** @type {const} */ ('switch'),
            labelKey: 'shell.menu.workspace.switch',
            shortcut: 'workspace.switch',
          },
        ]
      : []),
    { id: /** @type {const} */ ('logout'), labelKey: 'shell.menu.logout.item' },
  ];
}

/** Up to two letters for the avatar: first and last word of a name, or the start of an email's local part. @param {string} name */
export function initialsOf(name) {
  const parts = name
    .replace(/@.*$/, '')
    .split(/[\s._-]+/)
    .filter(Boolean);
  const letters =
    parts.length > 1 ? parts[0][0] + (parts.at(-1) ?? '')[0] : (parts[0] ?? '').slice(0, 2);
  return letters.toUpperCase() || '?';
}

/** @param {unknown} value @returns {WorkspaceRef[]} the workspaces a session lists (id and name strings only) */
export const workspacesOf = (value) =>
  Array.isArray(value)
    ? value.filter((w) => typeof w?.id === 'string' && typeof w?.name === 'string')
    : [];
