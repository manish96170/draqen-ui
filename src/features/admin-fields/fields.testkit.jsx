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
import adminFields from '../../../locales/en/admin_fields.json';
import common from '../../../locales/en/common.json';
import feature from './feature.js';

/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;
globalThis.CSS ??= /** @type {any} */ ({
  escape: (/** @type {string} */ s) => s,
  supports: () => false,
});
const CATALOGS = /** @type {Record<string, any>} */ ({ a11y, common, admin_fields: adminFields });
/** @type {(() => void)[]} */
const cleanups = [];
afterEach(() => void cleanups.splice(0).forEach((fn) => fn()));

export const NAV = {
  sections: [
    { id: 'teams', teams: [{ id: 'team-1', key: 'ENG', name: 'Engineering', items: [] }] },
  ],
};
export const ADMIN = [
  'field.definition.read',
  'field.definition.manage',
  'field.usage.read',
  'field.config.read',
  'field.config.edit',
];
const T = '2026-11-01T00:00:00Z';

/** @param {string} key @param {string} name @param {string} type @param {object} [more] */
export const custom = (key, name, type, more = {}) => ({
  id: `id-${key}`,
  key,
  field: `custom.${key}`,
  kind: 'custom',
  archived: false,
  name_i18n: { en: name },
  type,
  version: 1,
  created_at: T,
  updated_at: T,
  ...more,
});

/** @param {string} key @param {string} name @param {string} type @param {string} [kind] */
export const builtin = (key, name, type, kind = 'builtin') => ({
  id: null,
  key,
  field: key,
  kind,
  archived: false,
  name_i18n: { en: name },
  type,
  version: 1,
});

/** Mounts the Fields route on a fake http whose `routes` map `"METHOD /path"` to a body or an error.
 * @param {{ routes: Record<string, any>, permissions?: string[], path?: string }} o */
export async function mountFields({
  routes,
  permissions = ['field.definition.read'],
  path = '/admin/fields',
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
  store.dispatch(sessionReady({ memberType: 'admin', permissions }));
  const i18n = createI18n({
    locale: 'en',
    dev: false,
    loaders: async (l, ns) => (l === 'en' ? (CATALOGS[ns] ?? null) : null),
  });
  await i18n.load(['common', 'a11y', 'admin_fields']);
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

/** @param {number} status @param {string} code */
export const apiError = (status, code) => new DraqenError({ code, status });
