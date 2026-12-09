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
]);

export const COMMAND_MENU_ACTION = 'app.command_menu';
export const SHORTCUT_HELP_ACTION = 'app.shortcut_help';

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
