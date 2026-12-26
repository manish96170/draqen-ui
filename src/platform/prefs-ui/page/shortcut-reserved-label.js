/** @param {(key: string) => string} t @param {string} owner */
export function reservedOwner(t, owner) {
  switch (owner) {
    case 'Chrome, Edge, Firefox or Safari':
      return t('prefs.shortcuts.owner.browser');
    case 'keyboard navigation':
      return t('prefs.shortcuts.owner.navigation');
    case 'keyboard layout switching':
      return t('prefs.shortcuts.owner.layout');
    case 'the operating system':
      return t('prefs.shortcuts.owner.system');
    case 'macOS text input':
      return t('prefs.shortcuts.owner.mac_input');
    case 'browser or text editing':
      return t('prefs.shortcuts.owner.editing');
    default:
      return owner;
  }
}
