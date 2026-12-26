import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { UNSAFE_PortalProvider as PortalProvider } from 'react-aria/PortalProvider';
import { expect, vi } from 'vitest';
import { createCommandRegistry } from '@/platform/command/registry.js';
import { I18nProvider } from '@/platform/i18n/react.js';
import { createI18n } from '@/platform/i18n/runtime.js';
import { CORE_ACTIONS } from '@/platform/keymap/core-shortcuts.js';
import { createKeymap } from '@/platform/keymap/keymap.js';
import { KeymapProvider } from '@/platform/keymap/react.jsx';
import { createMemoryHistory } from '@/platform/router/history.js';
import { RouterProvider } from '@/platform/router/react.jsx';
import { createRouter } from '@/platform/router/router.js';
import { createStore } from '@/platform/store/create-store.js';
import { StoreProvider } from '@/platform/store/react.js';
import { sessionReady } from '@/platform/store/session.js';
import shell from '../../../locales/en/shell.json';
import Menus from './Menus.jsx';
/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;
globalThis.CSS ??= /** @type {any} */ ({
  escape: (/** @type {string} */ s) => s,
  supports: () => false,
});

export const opened = { count: 0 };
const Page = () => <p>page</p>;
const routes = [
  '/',
  '/settings',
  '/other',
  '/preferences',
  '/preferences/account',
  '/admin/members',
].map((path) => ({
  id: `r${path}`,
  path,
  chunk: async () => ({ default: Page }),
}));
export const two = [
  { id: 'wsp_1', name: 'Acme' },
  { id: 'wsp_2', name: 'Beta' },
];

/** @param {Record<string, unknown>} [session] */
export async function mount(
  session = {},
  host = /** @type {Record<string, unknown> | null} */ (null),
  settingsTo = /** @type {string | undefined} */ (undefined),
) {
  const container = document.body.appendChild(document.createElement('draqen-app'));
  const i18n = createI18n({
    locale: 'en',
    loaders: async (_l, ns) => (ns === 'shell' ? shell : null),
  });
  await i18n.load(['shell']);
  const keymap = createKeymap({ platform: 'mac' });
  keymap.define([...CORE_ACTIONS]);
  const store = createStore();
  store.dispatch(
    sessionReady({
      user: { id: 'u', name: 'Ada Lovelace', email: 'ada@example.test' },
      workspace: two[0],
      workspaces: [two[0]],
      memberType: 'member',
      permissions: [],
      ...session,
    }),
  );
  const router = createRouter({ routes, history: createMemoryHistory('/'), basePath: '' });
  await router.start('/');
  const commands = createCommandRegistry();
  commands.register({
    id: 'shortcut-help',
    items: () => [
      {
        id: 'app.shortcut_help',
        title: 'x',
        when: () => false,
        perform: () => void (opened.count += 1),
      },
    ],
  });
  if (host) /** @type {any} */ (container).features = host;
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <PortalProvider getContainer={() => container}>
        <StoreProvider store={store}>
          <I18nProvider i18n={i18n}>
            <RouterProvider router={router}>
              <KeymapProvider keymap={keymap} root={container}>
                <button data-testid="outside">outside</button>
                <Menus kind="top" commands={commands} settingsTo={settingsTo} />
                <Menus kind="bottom" />
                <Menus kind="help" commands={commands} />
              </KeymapProvider>
            </RouterProvider>
          </I18nProvider>
        </StoreProvider>
      </PortalProvider>,
    );
  });
  return { container, commands, router, keymap, root };
}

export const keydown = (/** @type {Element} */ el, /** @type {string} */ key) =>
  act(async () => {
    el.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, composed: true }),
    );
  });
export const chord = async (
  /** @type {Element} */ el,
  /** @type {string} */ a,
  /** @type {string} */ b,
) => {
  await keydown(el, a);
  await keydown(el, b);
};
export const tick = () => act(async () => void (await new Promise((r) => setTimeout(r, 20))));
/** Opens a menu from its trigger with the keyboard. @param {Element} container @param {string} which */
export async function open(container, which) {
  const button = /** @type {HTMLElement} */ (
    container.querySelector(`[data-dq-menu=${which}] button`)
  );
  button.focus();
  await keydown(button, 'Enter');
  await vi.waitFor(() => expect(document.querySelector('[role=menu]')).not.toBeNull());
  return [...document.querySelectorAll('[role=menu] [role^=menuitem]')].map((e) => e.textContent);
}
