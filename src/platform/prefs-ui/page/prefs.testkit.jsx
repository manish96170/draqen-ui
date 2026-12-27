import { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { UNSAFE_PortalProvider as PortalProvider } from 'react-aria/PortalProvider';
import { afterEach } from 'vitest';
import { I18nProvider } from '@/platform/i18n/react.js';
import { createI18n } from '@/platform/i18n/runtime.js';
import { KeymapProvider } from '@/platform/keymap/react.jsx';
import { createMemoryHistory } from '@/platform/router/history.js';
import { Outlet, RouterProvider } from '@/platform/router/react.jsx';
import { createRouter } from '@/platform/router/router.js';
import { createLayoutStore } from '@/platform/shell/Sidebar/layout-store.js';
import a11y from '../../../../locales/en/a11y.json';
import common from '../../../../locales/en/common.json';
import prefs from '../../../../locales/en/prefs.json';
import shell from '../../../../locales/en/shell.json';
import { createMemoryPrefsAdapter } from '../prefs-adapters.js';
import { createPrefsClient } from '../prefs-client.js';
import { PrefsContext } from '../prefs-context.js';
import { createPrefsLayoutAdapter } from '../prefs-layout-adapter.js';
import { registerLayoutStore } from '../prefs-layout-store.js';
import { PREFS_ROUTES } from '../routes.js';
import { createStore } from '@/platform/store/create-store.js';
import { StoreProvider } from '@/platform/store/react.js';
import { sessionReady } from '@/platform/store/session.js';
import { BreakpointContext } from '@/platform/responsive/useBreakpoint.js';

/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;
globalThis.CSS ??= /** @type {any} */ ({
  escape: (/** @type {string} */ s) => s,
  supports: () => false,
});
const CATALOGS = /** @type {Record<string, any>} */ ({ a11y, common, prefs, shell });
/** @type {(() => void)[]} */
const cleanups = [];
afterEach(() => void cleanups.splice(0).forEach((fn) => fn()));

/** @type {(c: any) => void} */
let setClient = () => {};
/** @param {{ initial: any, children: import('react').ReactNode }} props */
function ClientSlot({ initial, children }) {
  const [client, set] = useState(initial);
  setClient = set;
  return <PrefsContext.Provider value={client}>{children}</PrefsContext.Provider>;
}

export const wait = (ms = 10) =>
  act(async () => void (await new Promise((r) => setTimeout(r, ms))));

/** Mounts the page at `path`, in a shadow root when `shadow` (the embedded mode). @param {{ path?: string, adapter?: any, shadow?: boolean, delay?: number, late?: boolean, memberType?: string | null, bp?: 'phone' | 'desktop', keymap?: import('@/platform/keymap/keymap.js').Keymap }} [o] */
export async function mountPrefs({
  path = '/preferences',
  adapter,
  shadow = false,
  delay = 0,
  late = false,
  memberType = 'staff',
  bp = 'desktop',
  keymap,
} = {}) {
  const store = createStore();
  store.dispatch(sessionReady({ memberType }));
  const i18n = createI18n({
    locale: 'en',
    dev: false,
    loaders: async (l, ns) => (l === 'en' ? (CATALOGS[ns] ?? null) : null),
  });
  await i18n.load(['common', 'a11y', 'prefs', 'shell']);
  const mem = adapter ?? createMemoryPrefsAdapter({ locked: ['density'] });
  const client = createPrefsClient(mem, { delay });
  await client.load();
  const layoutStore = createLayoutStore(createPrefsLayoutAdapter(client), { delay: 0 });
  registerLayoutStore(client, layoutStore);
  const router = createRouter({
    routes: PREFS_ROUTES,
    history: createMemoryHistory(path),
    basePath: '',
  });
  await router.start(path);
  const host = document.body.appendChild(document.createElement('div'));
  const scope = shadow ? host.attachShadow({ mode: 'open' }) : host;
  const mount = scope.appendChild(document.createElement('div'));
  const layer = scope.appendChild(document.createElement('div'));
  const root = createRoot(mount);
  await act(async () =>
    root.render(
      <PortalProvider getContainer={() => layer}>
        <I18nProvider i18n={i18n}>
          <StoreProvider store={store}>
            <RouterProvider router={router}>
              <BreakpointContext.Provider value={{ get: () => bp, subscribe: () => () => {} }}>
                <ClientSlot initial={late ? null : client}>
                  {keymap ? (
                    <KeymapProvider keymap={keymap} root={mount}>
                      <Outlet />
                    </KeymapProvider>
                  ) : (
                    <Outlet />
                  )}
                </ClientSlot>
              </BreakpointContext.Provider>
            </RouterProvider>
          </StoreProvider>
        </I18nProvider>
      </PortalProvider>,
    ),
  );
  cleanups.push(() => {
    act(() => root.unmount());
    host.remove();
  });
  return {
    scope,
    store,
    mem,
    client,
    router,
    layer,
    layoutStore,
    provide: () => act(async () => setClient(client)),
  };
}
