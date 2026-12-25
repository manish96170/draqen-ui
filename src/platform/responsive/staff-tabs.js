// The phone bottom bar of the staff layout (F26 9.11): Inbox, My issues, Search, Create, Menu.
// Destinations come from the nav registry (feature manifests); a tab whose feature has not registered a nav item
// still links to the documented route, so it ends on the Not found screen like the customer tabs do.

/** @typedef {{ id: string, icon: string, to?: string }} StaffTab */

const TABS = [
  { id: 'inbox', icon: 'inbox', fallback: '/inbox' },
  { id: 'my_issues', icon: 'user', fallback: '/my-issues' },
  { id: 'search', icon: 'search' },
  { id: 'create', icon: 'plus', fallback: '/new' },
  { id: 'menu', icon: 'list' },
];

/** `my-issues` and `my_issues` are the same name. @param {string} s */
const norm = (s) => s.replaceAll('-', '_');

/** @param {import('@/platform/shell/nav.js').NavLink} link @param {string} id */
const matches = (link, id) =>
  [link.id, link.routeId, link.featureId].some((s) => {
    const k = norm(s);
    return k === id || k.startsWith(`${id}.`);
  });

/** @param {import('@/platform/shell/nav.js').ShellNav} nav @returns {StaffTab[]} */
export function staffTabs(nav) {
  const links = nav.groups.flatMap((g) => g.items);
  return TABS.map(({ fallback, ...tab }) => ({
    ...tab,
    to: fallback ? (links.find((l) => matches(l, tab.id))?.to ?? fallback) : undefined,
  }));
}

/** Whether `path` is the tab's page or below it. @param {string} path @param {string | undefined} to */
export const isCurrent = (path, to) => !!to && (path === to || path.startsWith(`${to}/`));
