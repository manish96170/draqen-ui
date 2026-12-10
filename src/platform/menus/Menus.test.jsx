import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { UNSAFE_PortalProvider as PortalProvider } from 'react-aria/PortalProvider';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { queryCommands } from '@/platform/command/query.js';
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
import { controllerFor } from './controller.js';
import Menus from './Menus.jsx';

/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;
globalThis.CSS ??= /** @type {any} */ ({
  escape: (/** @type {string} */ s) => s,
  supports: () => false,
});

const Page = () => <p>page</p>;
const routes = ['/', '/preferences', '/preferences/account', '/admin/members'].map((path) => ({
  id: `r${path}`,
  path,
  chunk: async () => ({ default: Page }),
}));
const two = [
  { id: 'wsp_1', name: 'Acme' },
  { id: 'wsp_2', name: 'Beta' },
];

/** @param {Record<string, unknown>} [session] */
async function mount(session = {}) {
  const container = document.body.appendChild(document.createElement('div'));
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
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <PortalProvider getContainer={() => container}>
        <StoreProvider store={store}>
          <I18nProvider i18n={i18n}>
            <RouterProvider router={router}>
              <KeymapProvider keymap={keymap} root={container}>
                <button data-testid="outside">outside</button>
                <Menus kind="top" commands={commands} />
                <Menus kind="bottom" />
              </KeymapProvider>
            </RouterProvider>
          </I18nProvider>
        </StoreProvider>
      </PortalProvider>,
    );
  });
  return { container, commands, router, keymap, root };
}

const keydown = (/** @type {Element} */ el, /** @type {string} */ key) =>
  act(async () => {
    el.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, composed: true }),
    );
  });
const chord = async (
  /** @type {Element} */ el,
  /** @type {string} */ a,
  /** @type {string} */ b,
) => {
  await keydown(el, a);
  await keydown(el, b);
};
const tick = () => act(async () => void (await new Promise((r) => setTimeout(r, 20))));
/** Opens a menu from its trigger with the keyboard. @param {Element} container @param {string} which */
async function open(container, which) {
  const button = /** @type {HTMLElement} */ (
    container.querySelector(`[data-dq-menu=${which}] button`)
  );
  button.focus();
  await keydown(button, 'Enter');
  await vi.waitFor(() => expect(document.querySelector('[role=menu]')).not.toBeNull());
  return [...document.querySelectorAll('[role=menu] [role^=menuitem]')].map((e) => e.textContent);
}

afterEach(() => document.body.replaceChildren());

describe('workspace menu', () => {
  it('names the workspace, lists Settings and Log out, and hides members and switch for a plain member', async () => {
    const { container } = await mount();
    const button = container.querySelector('[data-dq-menu=workspace] button');
    expect(button?.textContent).toBe('Acme');
    expect(button?.getAttribute('aria-label')).toBe('Workspace menu: Acme');
    await open(container, 'workspace');
    const labels = [...document.querySelectorAll('[role=menuitem] .dq-menu-label')].map(
      (e) => e.textContent,
    );
    expect(labels).toEqual(['Settings', 'Log out']);
    expect(document.querySelector('[role=menuitem] kbd')?.textContent).toBe('G S');
  });

  it('shows Invite and manage members with admin.access and Switch workspace with two workspaces (O W)', async () => {
    const { container } = await mount({ permissions: ['admin.access'], workspaces: two });
    await open(container, 'workspace');
    const labels = [...document.querySelectorAll('[role=menuitem] .dq-menu-label')].map(
      (e) => e.textContent,
    );
    expect(labels).toEqual([
      'Settings',
      'Invite and manage members',
      'Switch workspace',
      'Log out',
    ]);
    const keys = [...document.querySelectorAll('[role=menuitem] kbd')].map((e) => e.textContent);
    expect(keys).toEqual(['G S', 'O W']);
  });

  it('is absent in the customer layout', async () => {
    const { container, commands } = await mount({ memberType: 'customer' });
    expect(container.querySelector('[data-dq-menu=workspace]')).toBeNull();
    expect(container.querySelector('[data-dq-menu=user]')).not.toBeNull();
    const ctx = /** @type {any} */ ({
      t: (/** @type {string} */ k) => shell[/** @type {keyof typeof shell} */ (k)] ?? k,
      can: () => true,
      entitled: () => true,
    });
    expect(queryCommands(commands, '', ctx).items.map((i) => i.id)).toEqual(['session.logout']);
  });
});

describe('shortcuts and commands', () => {
  it('G S opens settings; O W opens the switcher only with two workspaces', async () => {
    const one = await mount();
    await chord(one.container.querySelector('[data-testid=outside]') ?? one.container, 'g', 's');
    expect(one.router.getState().path).toBe('/preferences');
    await chord(one.container, 'o', 'w');
    expect(document.querySelector('[role=dialog]')).toBeNull();
    await act(async () => one.root.unmount());
    document.body.replaceChildren();

    const many = await mount({ workspaces: two });
    await chord(many.container, 'o', 'w');
    await vi.waitFor(() => expect(document.querySelector('[role=dialog]')).not.toBeNull());
    expect(document.querySelector('[role=dialog]')?.textContent).toContain('Beta');
  });

  it('the command menu offers Settings, Switch workspace and Log out with their keys', async () => {
    const { commands } = await mount({ workspaces: two });
    const ctx = /** @type {any} */ ({
      t: (/** @type {string} */ k) => shell[/** @type {keyof typeof shell} */ (k)] ?? k,
      can: () => true,
      entitled: () => true,
    });
    const items = queryCommands(commands, '', ctx).items;
    expect(items.map((i) => [i.title, i.shortcut]).sort()).toEqual([
      ['Log out', undefined],
      ['Settings', 'nav.settings'],
      ['Switch workspace', 'workspace.switch'],
    ]);
  });
});

describe('Log out', () => {
  it('raises draqen:sign-out on the host when nothing is unsynced', async () => {
    const { container, commands, keymap } = await mount();
    const seen = vi.fn();
    container.addEventListener('draqen:sign-out', seen);
    await tick();
    const ctx = /** @type {any} */ ({
      t: (/** @type {string} */ k) => k,
      can: () => true,
      entitled: () => true,
    });
    const logout = queryCommands(commands, '', ctx).items.find((i) => i.id === 'session.logout');
    await act(async () => {
      await logout?.perform(ctx, { close() {} });
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(seen).toHaveBeenCalledTimes(1);
    expect(controllerFor(keymap).getState().logout).toBeNull();
  });

  it('asks about unsynced changes first; Stay keeps the session, Discard signs out', async () => {
    const { container, keymap } = await mount();
    const seen = vi.fn();
    container.addEventListener('draqen:sign-out', seen);
    await tick();
    const controller = controllerFor(keymap);
    controller.configure({ pending: async () => 2 });
    await act(async () => void (await controller.logout()));
    const dialog = await vi.waitFor(() => {
      const d = document.querySelector('[role=alertdialog]');
      expect(d).not.toBeNull();
      return /** @type {Element} */ (d);
    });
    expect(dialog.textContent).toContain('2 unsynced changes');
    expect(seen).not.toHaveBeenCalled();
    const buttons = [...dialog.querySelectorAll('button')];
    await keydown(buttons[0], 'Enter');
    expect(seen).not.toHaveBeenCalled();
    await act(async () => void (await controller.logout()));
    expect(controller.getState().logout).toBe(2);
    controller.confirmLogout();
    expect(seen).toHaveBeenCalledTimes(1);
  });
});

describe('user menu', () => {
  it('lists Profile, Preferences, theme, language and Log out for staff; no Profile for customers', async () => {
    const staff = await mount();
    await open(staff.container, 'user');
    const text = document.querySelector('[role=menu]')?.textContent ?? '';
    for (const word of [
      'Profile',
      'Preferences',
      'Theme',
      'System',
      'High contrast',
      'Language',
      'English',
      'Log out',
    ])
      expect(text).toContain(word);
    expect(document.querySelectorAll('[role=menuitemradio]').length).toBeGreaterThan(4);
    await act(async () => staff.root.unmount());
    document.body.replaceChildren();

    const customer = await mount({ memberType: 'customer' });
    await open(customer.container, 'user');
    const reduced = document.querySelector('[role=menu]')?.textContent ?? '';
    expect(reduced).not.toContain('Profile');
    expect(reduced).toContain('Log out');
  });
});
