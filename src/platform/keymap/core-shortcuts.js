// Shortcuts the platform itself owns. Feature shortcuts come from the feature manifests.

/** @type {readonly import('./conflicts.js').KeyAction[]} */
export const CORE_ACTIONS = Object.freeze([
  {
    id: 'app.command_menu',
    keys: ['Mod+k'],
    scope: 'global',
    group: 'general',
    labelKey: 'shell.shortcut.command_menu.label',
    allowInEditor: true,
    overDialog: true,
  },
  {
    id: 'app.shortcut_help',
    keys: ['?'],
    scope: 'global',
    group: 'general',
    labelKey: 'shell.shortcut.help.label',
  },
  {
    id: 'nav.settings',
    keys: ['g s'],
    scope: 'global',
    labelKey: 'shell.menu.workspace.settings',
  },
  {
    id: 'workspace.switch',
    keys: ['o w'],
    scope: 'global',
    labelKey: 'shell.menu.workspace.switch',
  },
]);

export const COMMAND_MENU_ACTION = 'app.command_menu';
export const SHORTCUT_HELP_ACTION = 'app.shortcut_help';
export const SETTINGS_ACTION = 'nav.settings';
export const SWITCH_WORKSPACE_ACTION = 'workspace.switch';

/**
 * Feature manifest shortcuts (`{ id, chord, scope }`) as keymap actions.
 * @param {readonly { id: string, chord: string, scope?: string, featureId?: string }[]} shortcuts
 * @returns {import('./conflicts.js').KeyAction[]}
 */
export const actionsFromShortcuts = (shortcuts) =>
  shortcuts.map((s) => ({
    id: s.id,
    keys: [s.chord],
    scope: s.scope ?? 'global',
    featureId: s.featureId,
  }));
