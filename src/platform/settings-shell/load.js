/** @type {import('react').ComponentType<any> | undefined} */
let component;
export const preferences = () =>
  Promise.all([import('./SettingsPage.jsx'), import('../prefs-ui/page/PreferencesPage.jsx')]).then(
    ([shell, page]) => ({ default: (component ??= shell.wrapSettingsPage(page.default)) }),
  );
