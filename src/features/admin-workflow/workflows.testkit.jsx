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
import adminWorkflows from '../../../locales/en/admin_workflows.json';
import common from '../../../locales/en/common.json';
import feature from './feature.js';

/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;
globalThis.CSS ??= /** @type {any} */ ({
  escape: (/** @type {string} */ s) => s,
  supports: () => false,
});
const CATALOGS = /** @type {Record<string, any>} */ ({
  a11y,
  common,
  admin_workflows: adminWorkflows,
});
/** @type {(() => void)[]} */
const cleanups = [];
afterEach(() => void cleanups.splice(0).forEach((fn) => fn()));

export const NAV = {
  sections: [
    {
      id: 'teams',
      teams: [
        { id: 'team-1', key: 'ENG', name: 'Engineering', items: [] },
        { id: 'team-2', key: 'OPS', name: 'Operations', items: [] },
      ],
    },
  ],
};
export const EDITOR = [
  'workflow.read',
  'workflow.edit',
  'workflow.transitions.edit',
  'gate.manage',
  'sla.policy.manage',
  'workflow.publish',
  'workflow.status.visibility.manage',
  'gate.read',
];
export const WF_ID = '00000000-0000-4000-8000-000000000a01';
const T = '2026-11-01T00:00:00Z';

/** @param {number} n @param {string} name @param {string} category @param {object} [more] */
export const status = (n, name, category, more = {}) => ({
  id: `s${n}`,
  workflow_id: WF_ID,
  name_default: name,
  name_i18n: { en: name },
  category,
  color: '#888888',
  is_default: n === 1,
  sort_key: String(n),
  ...more,
});

export const DOC = {
  statuses: [
    status(2, 'Doing', 'started'),
    status(1, 'Todo', 'unstarted'),
    status(3, 'Done', 'completed', { customer_label: { en: 'Resolved' } }),
  ],
  transitions: [
    {
      id: 't1',
      from_status_id: 's1',
      to_status_id: 's2',
      is_enabled: true,
      access_mode: 'everyone',
      gates: [],
    },
    {
      id: 't2',
      from_status_id: 's2',
      to_status_id: 's3',
      is_enabled: true,
      access_mode: 'restricted',
      gates: [
        {
          id: 'g1',
          gate_type: 'comment_required',
          is_enabled: true,
          position: 1,
          transition_id: 't2',
          config: {},
        },
      ],
    },
  ],
};

/** @param {object} [more] */
export const workflow = (more = {}) => ({
  id: WF_ID,
  name_default: 'Support',
  name_i18n: { en: 'Support' },
  archived_at: null,
  created_at: T,
  updated_at: T,
  published_version: 2,
  version: 2,
  usage: { teams: 2, issue_types: 3, issues: 41 },
  live: DOC,
  ...more,
});

export const DRAFT = { id: 'd1', base_version: 2, status: 'open', version: 4, document: DOC };

/** Mounts the Workflows route on a fake http whose `routes` map `"METHOD /path"` to a body or an error.
 * @param {{ routes: Record<string, any>, permissions?: string[], path?: string }} o */
export async function mountWorkflows({
  routes,
  permissions = ['workflow.read'],
  path = '/admin/workflows',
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
  await i18n.load(['common', 'a11y', 'admin_workflows']);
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
