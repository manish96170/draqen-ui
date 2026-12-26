/** Clear user-hidden sections, items and team children without disturbing order or other layout preferences.
 * @param {import('@/platform/shell/Sidebar/resolve.js').Layout} layout
 * @returns {import('@/platform/shell/Sidebar/resolve.js').Layout}
 */
export function showHidden(layout) {
  if (!layout?.sidebar?.sections) return layout;
  return {
    ...layout,
    sidebar: {
      ...layout.sidebar,
      sections: layout.sidebar.sections.map((s) => ({
        ...s,
        hidden: false,
        hidden_items: [],
        ...(s.items && !Array.isArray(s.items)
          ? {
              items: Object.fromEntries(
                Object.entries(s.items).map(([id, item]) => [
                  id,
                  { .../** @type {object} */ (item), hidden_children: [] },
                ]),
              ),
            }
          : {}),
      })),
    },
  };
}
