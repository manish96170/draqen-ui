import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { UNSAFE_PortalProvider as PortalProvider } from 'react-aria/PortalProvider';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCommandRegistry } from './registry.js';
import { createKeymap } from '../keymap/keymap.js';
import { CORE_ACTIONS } from '../keymap/core-shortcuts.js';
import { KeymapProvider } from '../keymap/react.jsx';
import { createI18n } from '../i18n/runtime.js';
import { I18nProvider } from '../i18n/react.js';
import { StoreProvider } from '../store/react.js';
import { createStore } from '../store/create-store.js';
import { sessionReady } from '../store/session.js';
import { RouterProvider } from '../router/react.jsx';
import { createRouter } from '../router/router.js';
import { createMemoryHistory } from '../router/history.js';
import { CommandMenuHost } from './CommandMenuHost.jsx';
import shell from '../../../locales/en/shell.json';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// jsdom has no CSS namespace; React Aria's modal uses CSS.escape.
globalThis.CSS ??= /** @type {any} */ ({
  escape: (/** @type {string} */ s) => s,
  supports: () => false,
});

/** @param {{ commands: any[], permissions?: string[] }} o */
async function mount({ commands, permissions = [] }) {
  const container = document.body.appendChild(document.createElement('div'));
  const i18n = createI18n({
    locale: 'en',
    loaders: async (_l, ns) => (ns === 'shell' ? shell : null),
  });
  await i18n.load(['shell']);
  const keymap = createKeymap({ platform: 'win' });
  keymap.define(CORE_ACTIONS);
  const registry = createCommandRegistry();
  registry.register({ id: 'test', items: () => commands });
  const store = createStore();
  store.dispatch(sessionReady({ permissions }));
  const router = createRouter({
    routes: [],
    history: createMemoryHistory('/'),
    basePath: '',
    emit: () => {},
  });
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <PortalProvider getContainer={() => container}>
        <StoreProvider store={store}>
          <I18nProvider i18n={i18n}>
            <RouterProvider router={router}>
              <KeymapProvider keymap={keymap} root={container}>
                <button data-testid="outside">outside</button>
                <CommandMenuHost registry={registry} />
              </KeymapProvider>
            </RouterProvider>
          </I18nProvider>
        </StoreProvider>
      </PortalProvider>,
    );
  });
  return { container, root, keymap, registry };
}

const press = async (/** @type {Element} */ el, /** @type {KeyboardEventInit} */ init) =>
  act(async () => {
    el.dispatchEvent(
      new KeyboardEvent('keydown', { bubbles: true, cancelable: true, composed: true, ...init }),
    );
  });

const settle = () => act(async () => void (await new Promise((r) => setTimeout(r, 20))));

afterEach(() => document.body.replaceChildren());

describe('command menu', () => {
  it('opens on Mod+K, filters, runs the command with Enter and closes', async () => {
    const run = vi.fn();
    const { container } = await mount({
      commands: [
        {
          id: 'a',
          title: 'Go to inbox',
          section: 'navigate',
          perform: (/** @type {any} */ _c, /** @type {any} */ { close }) => (close(), run('inbox')),
        },
        { id: 'b', title: 'Toggle theme', section: 'actions', perform: () => run('theme') },
      ],
    });
    const outside = /** @type {HTMLElement} */ (container.querySelector('[data-testid=outside]'));
    outside.focus();
    expect(document.querySelector('[role=dialog]')).toBeNull();
    await press(outside, { key: 'k', ctrlKey: true });
    await vi.waitFor(() => expect(document.querySelector('[role=dialog]')).not.toBeNull(), {
      timeout: 5000,
    });
    const dialog = document.querySelector('[role=dialog]');
    expect(dialog?.getAttribute('aria-label')).toBe('Command menu');
    const input = /** @type {HTMLInputElement} */ (document.querySelector('input'));
    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(input.getAttribute('aria-controls')).toBe(document.querySelector('[role=listbox]')?.id);
    expect(document.querySelector('[role=listbox]')).not.toBeNull();
    expect(document.querySelectorAll('[role=option]')).toHaveLength(2);
    expect(document.activeElement).toBe(input);

    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    await act(async () => {
      setValue?.call(input, 'theme');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const options = [...document.querySelectorAll('[role=option]')];
    expect(options.map((o) => o.textContent)).toEqual(['Toggle theme']);

    await press(input, { key: 'ArrowDown' });
    expect(input.getAttribute('aria-activedescendant')).toBe(options[0].id);
    await press(input, { key: 'Enter' });
    await act(
      async () =>
        void input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true })),
    );
    await settle();
    expect(run).toHaveBeenCalledWith('theme');
    expect(document.querySelector('[role=dialog]')).toBeNull();
  });

  it('shows an empty state, and Mod+K toggles it closed', async () => {
    const { container } = await mount({
      commands: [{ id: 'a', title: 'Alpha', perform: () => {} }],
    });
    const outside = /** @type {HTMLElement} */ (container.querySelector('[data-testid=outside]'));
    await press(outside, { key: 'k', ctrlKey: true });
    await settle();
    const input = /** @type {HTMLInputElement} */ (document.querySelector('input'));
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    await act(async () => {
      setValue?.call(input, 'zzzz');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(document.body.textContent).toContain('No results');
    await press(input, { key: 'k', ctrlKey: true });
    await settle();
    expect(document.querySelector('[role=dialog]')).toBeNull();
  });

  it('hides commands whose permission atom the session lacks', async () => {
    const commands = [
      { id: 'a', title: 'Public', perform: () => {} },
      { id: 'b', title: 'Admin only', atom: 'admin.access', perform: () => {} },
    ];
    const denied = await mount({ commands });
    await press(denied.container.querySelector('button') ?? document.body, {
      key: 'k',
      ctrlKey: true,
    });
    await settle();
    expect([...document.querySelectorAll('[role=option]')].map((o) => o.textContent)).toEqual([
      'Public',
    ]);
    await act(async () => denied.root.unmount());
    document.body.replaceChildren();
    const allowed = await mount({ commands, permissions: ['admin.access'] });
    await press(allowed.container.querySelector('button') ?? document.body, {
      key: 'k',
      ctrlKey: true,
    });
    await settle();
    expect(document.querySelectorAll('[role=option]')).toHaveLength(2);
  });

  it('shows the context pill and its commands first; clearing the context removes both', async () => {
    const run = vi.fn();
    const { container, registry } = await mount({
      commands: [{ id: 'g', title: 'Global thing', perform: () => {} }],
    });
    const off = registry.registerContext({
      scope: 'selection',
      targets: ['A-1', 'A-2', 'A-3'],
      commands: (targets) => [{ id: 'c', title: 'Close them', perform: () => run(targets) }],
    });
    const outside = /** @type {HTMLElement} */ (container.querySelector('[data-testid=outside]'));
    await press(outside, { key: 'k', ctrlKey: true });
    await settle();
    const pill = document.querySelector('.dq-command-pill');
    expect(pill?.textContent).toBe('3 items');
    expect(document.querySelector('[role=dialog]')?.getAttribute('aria-describedby')).toBe(
      pill?.id,
    );
    expect([...document.querySelectorAll('[role=option]')].map((o) => o.textContent)).toEqual([
      'Close them',
      'Global thing',
    ]);
    await act(async () => off());
    expect(document.querySelector('.dq-command-pill')).toBeNull();
    expect(document.querySelector('[role=dialog]')?.hasAttribute('aria-describedby')).toBe(false);
    expect([...document.querySelectorAll('[role=option]')].map((o) => o.textContent)).toEqual([
      'Global thing',
    ]);
  });
});
