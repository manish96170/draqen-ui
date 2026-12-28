import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { UNSAFE_PortalProvider as PortalProvider } from 'react-aria/PortalProvider';
import { afterEach } from 'vitest';
import {
  DraqenError,
  I18nProvider,
  Outlet,
  RouterProvider,
  StoreProvider,
  createI18n,
  createMemoryHistory,
  createRouter,
  createStore,
  sessionReady,
} from '@/platform';
import a11y from '../../../locales/en/a11y.json';
import common from '../../../locales/en/common.json';
import customers from '../../../locales/en/customers.json';
import feature from './feature.js';

/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;
globalThis.CSS ??= /** @type {any} */ ({
  escape: (/** @type {string} */ s) => s,
  supports: () => false,
});
const CATALOGS = /** @type {Record<string, any>} */ ({ a11y, common, customers });
/** @type {(() => void)[]} */
const cleanups = [];
afterEach(() => void cleanups.splice(0).forEach((fn) => fn()));

/** @param {string} id @param {string} name @param {string} status @param {object} [more] */
export const customer = (id, name, status, more = {}) => ({
  id,
  name,
  slug: name.toLowerCase().replace(/\W+/g, '-'),
  status,
  open_issue_count: 2,
  created_at: '2026-11-01T00:00:00Z',
  updated_at: '2026-11-01T00:00:00Z',
  version: 1,
  ...more,
});

export const PAGE_END = { end_cursor: null, has_next_page: false };

/** Mounts the Customers route on a fake http whose `routes` map `"METHOD /path"` to a body or an error.
 * @param {{ routes: Record<string, any>, permissions?: string[], path?: string }} o */
export async function mountCustomers({
  routes,
  permissions = ['customer.read'],
  path = '/customers',
}) {
  const calls =
    /** @type {{ method: string, path: string, body?: any, headers?: any, query?: any }[]} */ ([]);
  const http = {
    request: async (/** @type {string} */ full, /** @type {any} */ o = {}) => {
      const p = full.replace(/^\/v1/, '');
      const method = o.method ?? 'GET';
      calls.push({ method, path: p, body: o.body, headers: o.headers, query: o.query });
      const hit = routes[`${method} ${p}`];
      const out = typeof hit === 'function' ? hit(o) : hit;
      if (out instanceof Error) throw out;
      if (out === undefined)
        throw Object.assign(new Error('nf'), { code: 'not_found', status: 404 });
      return out;
    },
  };
  const store = createStore({ http: /** @type {any} */ (http) });
  store.dispatch(sessionReady({ memberType: 'member', permissions }));
  const i18n = createI18n({
    locale: 'en',
    dev: false,
    loaders: async (l, ns) => (l === 'en' ? (CATALOGS[ns] ?? null) : null),
  });
  await i18n.load(['common', 'a11y', 'customers']);
  const router = createRouter({
    routes: feature.routes,
    history: createMemoryHistory(path),
    basePath: '',
  });
  await router.start(path);
  const host = document.body.appendChild(document.createElement('div'));
  const layer = host.appendChild(document.createElement('div'));
  const mount = host.appendChild(document.createElement('div'));
  const root = createRoot(mount);
  await act(async () =>
    root.render(
      <PortalProvider getContainer={() => layer}>
        <I18nProvider i18n={i18n}>
          <StoreProvider store={store}>
            <RouterProvider router={router}>
              <Outlet />
            </RouterProvider>
          </StoreProvider>
        </I18nProvider>
      </PortalProvider>,
    ),
  );
  cleanups.push(() => {
    act(() => root.unmount());
    host.remove();
    store.dispose();
  });
  return { host, layer, calls };
}

export const settle = (ms = 20) =>
  act(async () => void (await new Promise((r) => setTimeout(r, ms))));

/** @param {number} status @param {string} code */
export const apiError = (status, code) => new DraqenError({ code, status });
