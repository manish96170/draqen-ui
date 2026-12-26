// Starts the prefs services once the session is ready (lazy chunk) and tears them down with the tree.
import { useEffect, useState } from 'react';
import { useSelector } from '@/platform/store/react.js';
import { selectSession } from '@/platform/store/session.js';
import { useKeymap } from '@/platform/keymap/react.jsx';

/**
 * @typedef {{ theme: { set(t: string | null): void }, host: () => { theme: string | null, density: string | null },
 *   hooks: { apply: (() => void) | null } }} PrefsChrome
 * @param {{ store: { http: any }, rootEl: HTMLElement, i18n: import('@/platform/i18n/runtime.js').I18n, chrome: PrefsChrome }} o
 * @returns {{ client: import('@/platform/prefs-ui/prefs-client.js').PrefsClient, layoutStore: import('@/platform/shell/Sidebar/layout-store.js').LayoutStore | null } | null}
 */
export function usePrefsServices({ store, rootEl, i18n, chrome }) {
  const keymap = useKeymap();
  const ready = useSelector(selectSession)?.status === 'ready';
  const [services, setServices] = useState(/** @type {any} */ (null));
  useEffect(() => {
    if (!ready) return undefined;
    let live = true; // Per-effect generation token: invalidate before an older startup can apply.
    /** @type {{ dispose(): void } | null} */
    let started = null;
    import('@/platform/prefs-ui/prefs-start.js')
      .then((m) =>
        m.startPrefs({
          http: store.http,
          rootEl,
          i18n,
          theme: chrome.theme,
          host: chrome.host,
          keymap,
          isCurrent: () => live,
        }),
      )
      .then((s) => {
        if (!live) return s.dispose();
        started = s;
        chrome.hooks.apply = s.apply;
        setServices(s);
      })
      .catch(() => {});
    return () => {
      live = false;
      chrome.hooks.apply = null;
      started?.dispose();
      setServices(null);
    };
  }, [ready, store, rootEl, i18n, chrome, keymap]);
  return services;
}
