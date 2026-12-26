// Boot of the prefs services (lazy chunk, loaded once the session is ready): the prefs client over the HTTP adapter
// (flag `VITE_DRAQEN_PREFS_API=true`, for when `/v1/me/prefs` exists) or the in-memory adapter, the live application
// of the effective prefs, and the sidebar layout store that persists through the client.
import { createLayoutStore } from '@/platform/shell/Sidebar/layout-store.js';
import { createHttpPrefsAdapter, createMemoryPrefsAdapter } from './prefs-adapters.js';
import { bindPrefs } from './prefs-apply.js';
import { createPrefsClient } from './prefs-client.js';
import { createPrefsLayoutAdapter } from './prefs-layout-adapter.js';
import { registerLayoutStore } from './prefs-layout-store.js';
import { bindShortcutPrefs } from './shortcut-prefs.js';

/**
 * @param {{ http: import('@/platform/api/http.js').Http, rootEl: HTMLElement, theme: { set(t: string | null): void },
 *   i18n: import('@/platform/i18n/runtime.js').I18n, host: () => { theme: string | null, density: string | null },
 *   keymap: import('@/platform/keymap/keymap.js').Keymap, isCurrent?: () => boolean }} o
 */
export async function startPrefs({
  http,
  rootEl,
  theme,
  i18n,
  host,
  keymap,
  isCurrent = () => true,
}) {
  const useApi = import.meta.env?.VITE_DRAQEN_PREFS_API === 'true';
  const client = createPrefsClient(
    useApi ? createHttpPrefsAdapter(http) : createMemoryPrefsAdapter(),
  );
  const loaded = await client.load();
  if (!isCurrent()) {
    client.dispose();
    return { client, layoutStore: null, apply: () => {}, dispose: () => {} };
  }
  const binding = bindPrefs({ client, rootEl, theme, i18n, host });
  const stopShortcuts = bindShortcutPrefs(client, keymap);
  const layoutStore = loaded ? createLayoutStore(createPrefsLayoutAdapter(client)) : null;
  if (layoutStore) registerLayoutStore(client, layoutStore);
  return {
    client,
    /** The sidebar store, or null when prefs could not be loaded (the sidebar keeps its memory default). */
    layoutStore,
    apply: binding.apply,
    dispose() {
      binding.dispose();
      stopShortcuts();
      client.dispose();
    },
  };
}
