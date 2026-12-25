// Sidebar layout store <-> prefs client: `shell_layout` is one key of the prefs. A refused or failed write
// throws, which makes the layout store roll back to the last saved layout.

/** @param {import('./prefs-client.js').PrefsClient} client @returns {import('@/platform/shell/Sidebar/layout-store.js').LayoutAdapter} */
export function createPrefsLayoutAdapter(client) {
  return {
    get: () => client.getSnapshot().values.shell_layout ?? null,
    subscribe: client.subscribe,
    async set(layout) {
      const out = await client.set({ shell_layout: layout }, { immediate: true });
      if (!out.ok) throw new Error(out.code ?? 'save_failed');
    },
  };
}
