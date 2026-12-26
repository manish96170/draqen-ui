import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { UNSAFE_PortalProvider as PortalProvider } from 'react-aria/PortalProvider';
import { expect, vi } from 'vitest';
import { createCommandRegistry } from '@/platform/command/registry.js';
import { I18nProvider } from '@/platform/i18n/react.js';
import { createI18n } from '@/platform/i18n/runtime.js';
import { createKeymap } from '@/platform/keymap/keymap.js';
import { KeymapProvider } from '@/platform/keymap/react.jsx';
import { createMemoryHistory } from '@/platform/router/history.js';
import { RouterProvider } from '@/platform/router/react.jsx';
import { createRouter } from '@/platform/router/router.js';
import { Shell } from '@/platform/shell/Shell.jsx';
import { createStore } from '@/platform/store/create-store.js';
import { StoreProvider } from '@/platform/store/react.js';
import { sessionReady } from '@/platform/store/session.js';
import a11y from '../../../locales/en/a11y.json';
import common from '../../../locales/en/common.json';
import shell from '../../../locales/en/shell.json';
import { BreakpointContext } from './useBreakpoint.js';

/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;
globalThis.CSS ??= /** @type {any} */ ({});
globalThis.CSS.escape ??= (/** @type {string} */ v) => v.replace(/[^\w-]/g, '\\$&');

const Page = () => <p>page</p>;
const paths = [
  '/',
  '/other',
  '/settings',
  '/inbox',
  '/portal/tickets',
  '/portal/new',
  '/portal/kb',
];
export const routes = paths.map((path) => ({
  id: path,
  path,
  title: () => `T${path}`,
  chunk: async () => ({ default: Page }),
}));
/** @type {import('@/platform/shell/nav.js').ShellNav} */
export const nav = {
  groups: [
    {
      group: 'personal',
      items: [
        {
          id: 'demo.home',
          labelKey: 'demo.nav.home.label',
          routeId: '/',
          to: '/',
          featureId: 'demo',
        },
      ],
    },
  ],
  settingsTo: null,
  namespaces: ['demo'],
};
const catalogs = /** @type {Record<string, Record<string, string>>} */ ({
  shell,
  common,
  a11y,
  demo: { 'demo.nav.home.label': 'Demo home' },
});

/** The app on a phone (a fixed breakpoint store, like the container observer would publish). @param {{ layout?: 'staff' | 'customer', bp?: string, memberType?: string, ready?: string, bottom?: import('react').ReactNode, navOverride?: typeof nav }} [o] */
export async function mountPhone({
  layout = 'staff',
  bp = 'phone',
  memberType = 'staff',
  ready = 'nav.dq-tabbar',
  bottom,
  navOverride = nav,
} = {}) {
  const i18n = createI18n({ locale: 'en', loaders: async (_l, ns) => catalogs[ns] ?? null });
  await i18n.load(['shell', 'common', 'a11y', 'demo']);
  const router = createRouter({ routes, history: createMemoryHistory('/'), basePath: '' });
  await router.start('/');
  const store = createStore();
  store.dispatch(
    sessionReady({
      user: { id: 'u', name: 'Pat Staff' },
      workspace: { id: 'w', name: 'Acme' },
      workspaces: [],
      memberType,
      permissions: [],
    }),
  );
  const commands = createCommandRegistry();
  const keymap = createKeymap({ platform: 'mac' });
  const layer = document.body.appendChild(document.createElement('div'));
  layer.setAttribute('data-dq-layer-root', '');
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const bpStore = { get: () => /** @type {any} */ (bp), subscribe: () => () => {} };
  await act(async () =>
    root.render(
      <PortalProvider getContainer={() => layer}>
        <StoreProvider store={store}>
          <I18nProvider i18n={i18n}>
            <RouterProvider router={router}>
              <KeymapProvider keymap={keymap} root={host}>
                <BreakpointContext.Provider value={bpStore}>
                  <Shell
                    layout={layout}
                    mode="standalone"
                    mount="light"
                    debug={false}
                    nav={navOverride}
                    commands={commands}
                    slots={{ bottom }}
                  />
                </BreakpointContext.Provider>
              </KeymapProvider>
            </RouterProvider>
          </I18nProvider>
        </StoreProvider>
      </PortalProvider>,
    ),
  );
  await vi.waitFor(
    () => expect(host.querySelector(bottom ? 'header .dq-nav-toggle' : ready)).not.toBeNull(),
    {
      timeout: 20000,
    },
  );
  return { host, layer, router, commands };
}
