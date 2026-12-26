// Associates the actual sidebar store with its client without adding anything to the boot chunk.
/** @type {WeakMap<import('./prefs-client.js').PrefsClient, import('@/platform/shell/Sidebar/layout-store.js').LayoutStore>} */
const stores = new WeakMap();

/** @param {import('./prefs-client.js').PrefsClient} client @param {import('@/platform/shell/Sidebar/layout-store.js').LayoutStore} store */
export const registerLayoutStore = (client, store) => stores.set(client, store);

/** @param {import('./prefs-client.js').PrefsClient} client */
export const getLayoutStore = (client) => stores.get(client);
