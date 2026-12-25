// Platform-owned routes (F26 9.10): the Preferences page belongs to the shell, not to a feature folder. The router has
// no optional segment, so `/preferences/:section?` is two routes. The page chunk is lazy (budget 25 KB gzip).
const page = () => import('./page/PreferencesPage.jsx');

export const PREFS_ROUTES = Object.freeze([
  { id: 'prefs', path: '/preferences', chunk: page },
  { id: 'prefs.section', path: '/preferences/:section', chunk: page },
]);
