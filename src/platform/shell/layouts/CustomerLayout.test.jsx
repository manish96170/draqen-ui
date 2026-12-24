// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { UNSAFE_PortalProvider as PortalProvider } from 'react-aria/PortalProvider';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCommandRegistry } from '@/platform/command/registry.js';
import { queryCommands } from '@/platform/command/query.js';
import { I18nProvider } from '@/platform/i18n/react.js';
import { createI18n } from '@/platform/i18n/runtime.js';
import { createMemoryHistory } from '@/platform/router/history.js';
import { RouterProvider } from '@/platform/router/react.jsx';
import { createRouter } from '@/platform/router/router.js';
import { createStore } from '@/platform/store/create-store.js';
import { StoreProvider } from '@/platform/store/react.js';
import { sessionReady } from '@/platform/store/session.js';
import { createKeymap } from '@/platform/keymap/keymap.js';
import { KeymapProvider } from '@/platform/keymap/react.jsx';
import common from '../../../../locales/en/common.json';
import shell from '../../../../locales/en/shell.json';
import { features } from '@/features/index.generated.js';
import { Shell } from '../Shell.jsx';
import { limitedRegistry, tabOfPath } from './customer-nav.js';

/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;
globalThis.CSS ??= /** @type {any} */ ({});
globalThis.CSS.escape ??= (/** @type {string} */ v) => v.replace(/[^\w-]/g, '\\$&');
afterEach(() => document.body.replaceChildren());

const Page = () => <p>page</p>;
const routes = ['/portal/tickets', '/portal/new', '/portal/kb', '/portal/tickets/:id'].map(
  (path) => ({
    id: path,
    path,
    chunk: async () => ({ default: Page }),
  }),
);

/** @param {readonly any[]} [table] */
async function mount(table = routes) {
  const i18n = createI18n({
    locale: 'en',
    loaders: async (_l, ns) => (ns === 'shell' ? shell : ns === 'common' ? common : null),
  });
  await i18n.load(['shell', 'common']);
  const router = createRouter({
    routes: table,
    history: createMemoryHistory('/portal/tickets'),
    basePath: '',
  });
  await router.start('/portal/tickets');
  const store = createStore();
  store.dispatch(
    sessionReady({
      user: { id: 'u', name: 'Cora Customer' },
      workspace: { id: 'w', name: 'Acme Support' },
      workspaces: [],
      memberType: 'customer',
      permissions: [],
    }),
  );
  const commands = createCommandRegistry();
  const keymap = createKeymap({ platform: 'mac' });
  const layer = document.body.appendChild(document.createElement('div'));
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  await act(async () =>
    root.render(
      <PortalProvider getContainer={() => layer}>
        <StoreProvider store={store}>
          <I18nProvider i18n={i18n}>
            <RouterProvider router={router}>
              <KeymapProvider keymap={keymap} root={host}>
                <Shell
                  layout="customer"
                  mode="standalone"
                  mount="light"
                  debug={false}
                  commands={commands}
                  slots={{ bottom: <p data-testid="bottom">bar</p> }}
                />
              </KeymapProvider>
            </RouterProvider>
          </I18nProvider>
        </StoreProvider>
      </PortalProvider>,
    ),
  );
  await vi.waitFor(() => expect(host.querySelector('[data-dq-menu=user]')).not.toBeNull(), {
    timeout: 20000,
  });
  return { host, router, commands, layer };
}
const key = (/** @type {Element} */ el, /** @type {string} */ k) =>
  act(
    () =>
      void el.dispatchEvent(
        new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }),
      ),
  );

describe('CustomerLayout', () => {
  it('has the brand, three tabs, the profile menu, no sidebar, and the bottom bar slot', async () => {
    const { host } = await mount();
    expect(host.querySelector('[data-dq-slot=sidebar]')).toBeNull();
    expect(host.querySelector('.dq-customer-name')?.textContent).toBe('Acme Support');
    const tabs = [...host.querySelectorAll('[role=tab]')];
    expect(tabs.map((t) => t.textContent)).toEqual(['My tickets', 'New ticket', 'Knowledge base']);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(host.querySelector('[role=tabpanel]')?.getAttribute('aria-labelledby')).toBe(tabs[0].id);
    expect(host.querySelector('[data-testid=bottom]')).not.toBeNull();
    expect(host.querySelector('[data-dq-menu=workspace]')).toBeNull();
  });

  it('arrow keys and Enter on the tabs navigate to the portal pages', async () => {
    const { host, router } = await mount();
    const first = /** @type {HTMLElement} */ (host.querySelector('[role=tab][aria-selected=true]'));
    first.focus();
    await key(first, 'ArrowRight');
    await vi.waitFor(() => expect(router.getState().path).toBe('/portal/new'));
    expect(host.querySelector('[role=tab][aria-selected=true]')?.textContent).toBe('New ticket');
    await act(() => router.navigate('/portal/tickets/7'));
    expect(host.querySelector('[role=tab][aria-selected=true]')?.textContent).toBe('My tickets');
  });

  it('opens the profile menu with theme, language and log out only', async () => {
    const { host } = await mount();
    const button = /** @type {HTMLElement} */ (host.querySelector('[data-dq-menu=user] button'));
    button.focus();
    await key(button, 'Enter');
    await act(async () => void (await new Promise((r) => setTimeout(r, 30))));
    const items = [...document.querySelectorAll('[role=menuitemradio], [role=menuitem]')].map(
      (e) => e.textContent,
    );
    expect(items).toContain('Log out');
    expect(items).not.toContain('Profile');
    expect(items).not.toContain('Preferences');
  });

  it('registers the three destinations in the command menu', async () => {
    const { commands } = await mount();
    const ctx = /** @type {any} */ ({
      t: (/** @type {string} */ k) => shell[/** @type {keyof typeof shell} */ (k)] ?? k,
      can: () => true,
      entitled: () => true,
    });
    const titles = queryCommands(commands, '', ctx).items.map((i) => i.title);
    expect(titles).toEqual(expect.arrayContaining(['My tickets', 'New ticket', 'Knowledge base']));
  });
});

describe('customer navigation helpers', () => {
  it('maps paths to tabs', () => {
    expect(tabOfPath('/portal/kb/a')).toBe('knowledge_base');
    expect(tabOfPath('/portal/tickets')).toBe('my_tickets');
    expect(tabOfPath('/elsewhere')).toBe('');
  });

  it('limits entity commands to tickets and the knowledge base', async () => {
    const registry = createCommandRegistry();
    const cmd = (/** @type {string} */ id, /** @type {string} */ entityType) => ({
      id,
      title: id,
      kind: /** @type {const} */ ('entity'),
      entityType,
      perform() {},
    });
    registry.register({
      id: 's',
      items: () => [cmd('t1', 'ticket'), cmd('i1', 'issue'), cmd('k1', 'kb')],
    });
    registry.register({
      id: 'late',
      items: async () => [cmd('p1', 'project'), cmd('t2', 'ticket')],
    });
    const ctx = /** @type {any} */ ({
      t: (/** @type {string} */ k) => k,
      can: () => true,
      entitled: () => true,
    });
    const out = queryCommands(limitedRegistry(registry), '', ctx);
    expect(out.items.map((i) => i.id).sort()).toEqual(['k1', 't1']);
    expect((await out.later)?.map((i) => i.id).sort()).toEqual(['k1', 't1', 't2']);
  });

  it('never offers staff commands or contexts to a customer', async () => {
    const registry = createCommandRegistry();
    const cmd = (/** @type {string} */ id, /** @type {any} */ extra = {}) => ({
      id,
      title: id,
      perform() {},
      ...extra,
    });
    registry.register({
      id: 'staff',
      items: () => [
        cmd('nav.settings', { kind: 'nav' }),
        cmd('admin.members', { kind: 'nav' }),
        cmd('pref.theme', { kind: 'pref' }),
        cmd('issue.create'),
        cmd('session.logout'),
        cmd('app.shortcut_help'),
        cmd('k1', { kind: 'entity', entityType: 'kb' }),
      ],
    });
    registry.registerContext({
      scope: 'issue',
      targets: [1],
      commands: () => [cmd('issue.assign'), cmd('issue.close')],
    });
    const ctx = /** @type {any} */ ({
      t: (/** @type {string} */ k) => k,
      can: () => true,
      entitled: () => true,
    });
    const limited = limitedRegistry(registry);
    expect(limited.contexts()).toEqual([]);
    const ids = queryCommands(limited, '', ctx)
      .items.map((i) => i.id)
      .sort();
    expect(ids).toEqual(['app.shortcut_help', 'k1', 'session.logout']);
    expect(queryCommands(registry, '', ctx).items.map((i) => i.id)).toContain('issue.assign');
  });

  it('with the production route table (no portal feature registers its routes yet) the tabs show the Not found screen', async () => {
    const { host, router } = await mount(features.flatMap((f) => f.routes));
    expect(router.getState().status).toBe('notfound');
    expect(host.querySelector('[role=tab][aria-selected=true]')?.textContent).toBe('My tickets');
    await vi.waitFor(() => expect(host.querySelector('h1')?.textContent).toBe('Page not found'));
    expect(host.querySelector('[data-dq-outlet]')?.getAttribute('data-dq-status')).toBe('notfound');
  });
});
