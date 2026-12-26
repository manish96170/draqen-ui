export const preferences = () =>
  Promise.all([import('./SettingsPage.jsx'), import('../prefs-ui/page/PreferencesPage.jsx')]).then(
    ([shell, page]) => ({ default: shell.wrapSettingsPage(page.default) }),
  );
