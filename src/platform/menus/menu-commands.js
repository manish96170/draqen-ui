// Command menu twins of the menu entries (F26-U54): Settings, Switch workspace, Log out. Log out has no key binding
// (Alt+Shift+letter is forbidden), only this entry and the two menus.
import {
  SETTINGS_ACTION,
  SHORTCUT_HELP_ACTION,
  SWITCH_WORKSPACE_ACTION,
} from '@/platform/keymap/core-shortcuts.js';

/** @typedef {{ close: () => void }} Helpers */

/** Opening a dialog waits until the command menu has returned focus to the page. @param {() => void} fn @param {Helpers} h */
const later = (fn, { close }) => (close(), void setTimeout(fn, 0));

/** @typedef {{ current: { staff: boolean, canSwitch: boolean, go: (where: 'settings') => void } }} Live */

/** @param {(key: string) => string} t @param {Live} live @returns {import('@/platform/command/registry.js').Command[]} */
const settings = (t, live) =>
  live.current.staff
    ? [
        {
          id: SETTINGS_ACTION,
          title: t('shell.menu.workspace.settings'),
          section: 'navigate',
          kind: 'nav',
          shortcut: SETTINGS_ACTION,
          perform: (_c, h) => (h.close(), live.current.go('settings')),
        },
      ]
    : [];

/** @param {(key: string) => string} t @param {Live} live @param {import('./controller.js').MenuController} controller @returns {import('@/platform/command/registry.js').Command[]} */
const switcher = (t, live, controller) =>
  live.current.canSwitch
    ? [
        {
          id: SWITCH_WORKSPACE_ACTION,
          title: t('shell.menu.workspace.switch'),
          section: 'actions',
          kind: 'action',
          shortcut: SWITCH_WORKSPACE_ACTION,
          perform: (_c, h) => later(controller.openSwitcher, h),
        },
      ]
    : [];

/**
 * @param {{ t: (key: string) => string, controller: import('./controller.js').MenuController, live: Live }} o
 * @returns {import('@/platform/command/registry.js').Command[]}
 */
export const menuCommands = ({ t, controller, live }) => [
  ...settings(t, live),
  ...switcher(t, live, controller),
  {
    id: 'session.logout',
    title: t('shell.menu.logout.item'),
    section: 'actions',
    kind: 'action',
    perform: (_c, h) => later(() => void controller.logout(), h),
  },
];

/**
 * Opens the keyboard shortcut dialog through the command the shortcut help host registered, so the Help menu does
 * not own the dialog. A no-op when that source is not registered.
 * @param {import('@/platform/command/registry.js').CommandRegistry} commands @param {(key: string) => string} t
 */
export async function openShortcutHelp(commands, t) {
  const source = commands.sources().find((s) => s.id === 'shortcut-help');
  const ctx = { t, can: () => true, entitled: () => true };
  const item = (await source?.items('', ctx))?.find((c) => c.id === SHORTCUT_HELP_ACTION);
  await item?.perform(ctx, { close: () => undefined });
}
