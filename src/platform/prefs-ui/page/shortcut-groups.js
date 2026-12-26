/** @param {import('@/platform/keymap/keymap.js').Keymap} keymap @param {(key: string, args?: any) => string} t @param {string} query */
export function shortcutGroups(keymap, t, query) {
  /** @type {Map<string, {action: import('@/platform/keymap/conflicts.js').KeyAction, label: string, keys: string[]}[]>} */
  const groups = new Map();
  const needle = query.trim().toLocaleLowerCase();
  for (const action of keymap.actions()) {
    // i18n-key: shell.shortcut.command_menu.label, shell.shortcut.help.label
    const label = action.labelKey ? t(action.labelKey) : humanizeAction(action.id);
    const keys = keymap.keysOf(action.id);
    if (needle && !`${label} ${action.id} ${keys.join(' ')}`.toLocaleLowerCase().includes(needle))
      continue;
    const group = action.group ?? 'general';
    groups.set(group, [...(groups.get(group) ?? []), { action, label, keys }]);
  }
  const names = /** @type {Record<string, string>} */ ({
    general: t('prefs.shortcuts.group.general'),
    navigation: t('prefs.shortcuts.group.navigation'),
    issue: t('prefs.shortcuts.group.issue'),
  });
  return [...groups].map(([id, rows]) => ({ name: names[id] ?? id, rows }));
}
/** Feature manifests may not supply a label key. @param {string} id */
export function humanizeAction(id) {
  const label = id.replace(/[._-]+/g, ' ').trim();
  return label === id ? label : label.replace(/^./u, (c) => c.toLocaleUpperCase());
}
