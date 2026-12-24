// Bridge: the registry-built ShellNav (nav.js) in the `items` shape resolveSidebar reads.
/** @param {import('../nav.js').ShellNav} nav @returns {import('./resolve.js').SidebarNav} */
export function toSidebarNav(nav) {
  return {
    items: Object.fromEntries(nav.groups.map((g) => [g.group, g.items.map((i) => ({ ...i }))])),
    layout_default: nav.layoutDefault ?? null,
  };
}

/** Visible part of a resolved sidebar as the groups the sidebar renders. @param {import('./resolve.js').ResolvedSidebar} sidebar @returns {import('../nav.js').NavGroup[]} */
export const visibleGroups = (sidebar) =>
  sidebar.sections
    .filter((s) => !s.hidden)
    .map((s) => ({
      group: s.id,
      items: /** @type {import('../nav.js').NavLink[]} */ (s.items.filter((i) => !i.hidden)),
    }));
