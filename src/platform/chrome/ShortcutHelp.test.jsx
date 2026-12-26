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
import { createStore } from '@/platform/store/create-store.js';
import { sessionReady } from '@/platform/store/session.js';
import { StoreProvider } from '@/platform/store/react.js';
import shell from '../../../locales/en/shell.json';
import { ShortcutHelpHost } from './ShortcutHelpHost.jsx';

/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;
// jsdom has no CSS namespace; React Aria's modal uses CSS.escape.
globalThis.CSS ??= /** @type {any} */ ({
  escape: (/** @type {string} */ s) => s,
  supports: () => false,
});

async function mount() {
  const container = document.body.appendChild(document.createElement('div'));
  const i18n = createI18n({
    locale: 'en',
    loaders: async (_l, ns) => (ns === 'shell' ? shell : null),
  });
  await i18n.load(['shell']);
  const keymap = createKeymap({ platform: 'mac' });
  keymap.define([...CORE_ACTIONS, { id: 'demo.go', keys: ['g d'], scope: 'global' }]);
  const store = createStore();
  store.dispatch(sessionReady({ permissions: [] }));
  const commands = createCommandRegistry();
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <PortalProvider getContainer={() => container}>
        <StoreProvider store={store}>
          <I18nProvider i18n={i18n}>
            <KeymapProvider keymap={keymap} root={container}>
              <button data-testid="outside">outside</button>
              <ShortcutHelpHost
                commands={commands}
                describe={(id) =>
                  id === 'demo.go' ? { labelKey: 'shell.footer.aria' } : undefined
                }
              />
            </KeymapProvider>
          </I18nProvider>
        </StoreProvider>
      </PortalProvider>,
    );
  });
  return { container, commands, root, keymap };
}

const press = async (/** @type {Element} */ el, /** @type {KeyboardEventInit} */ init) =>
  act(async () => {
    el.dispatchEvent(
      new KeyboardEvent('keydown', { bubbles: true, cancelable: true, composed: true, ...init }),
    );
  });

afterEach(() => document.body.replaceChildren());

describe('shortcut help dialog', () => {
  it('opens on ?, lists the keymap by scope with platform labels, closes on Esc', async () => {
    const { container } = await mount();
    const outside = /** @type {HTMLElement} */ (container.querySelector('[data-testid=outside]'));
    outside.focus();
    expect(document.querySelector('[role=dialog]')).toBeNull();
    await press(outside, { key: '?', shiftKey: true });
    await vi.waitFor(() => expect(document.querySelector('[role=dialog]')).not.toBeNull(), {
      timeout: 5000,
    });
    const dialog = /** @type {HTMLElement} */ (document.querySelector('[role=dialog]'));
    expect(dialog.getAttribute('aria-labelledby')).toBeTruthy();
    expect(dialog.querySelector('h2')?.textContent).toBe('Keyboard shortcuts');
    expect(dialog.querySelector('h3')?.textContent).toBe('General');
    const row = (/** @type {string} */ id) => dialog.querySelector(`[data-dq-action="${id}"]`);
    expect(row('app.command_menu')?.textContent).toBe('Open command menu\u2318K');
    expect(row('app.shortcut_help')?.textContent).toBe('Show keyboard shortcuts?');
    expect(row('demo.go')?.textContent).toBe('Page footerG D');
    await press(dialog, { key: 'Escape' });
    await vi.waitFor(() => expect(document.querySelector('[role=dialog]')).toBeNull());
  });

  it('adds a command to the command menu that opens the dialog after the menu closes', async () => {
    const { commands } = await mount();
    const t = (/** @type {string} */ k) =>
      k === 'shell.shortcut.help.label' ? 'Show keyboard shortcuts' : k;
    const ctx = /** @type {any} */ ({ t, can: () => true, entitled: () => true });
    const { items } = queryCommands(commands, 'keyboard', ctx);
    expect(items.map((i) => [i.id, i.title, i.shortcut])).toEqual([
      ['app.shortcut_help', 'Show keyboard shortcuts', 'app.shortcut_help'],
    ]);
    const close = vi.fn();
    await act(async () => {
      await items[0].perform(ctx, { close });
      await new Promise((r) => setTimeout(r, 10));
    });
    expect(close).toHaveBeenCalled();
    await vi.waitFor(() => expect(document.querySelector('[role=dialog]')).not.toBeNull(), {
      timeout: 5000,
    });
  });

  it('updates an open dialog when effective keys change', async () => {
    const { container, keymap } = await mount();
    const outside = /** @type {HTMLElement} */ (container.querySelector('[data-testid=outside]'));
    await press(outside, { key: '?', shiftKey: true });
    await vi.waitFor(() => expect(document.querySelector('[role=dialog]')).not.toBeNull());
    await act(async () => keymap.setOverrides({ 'demo.go': ['Mod+p'] }));
    expect(document.querySelector('[data-dq-action="demo.go"]')?.textContent).toBe('Page footer⌘P');
  });

  it('removes its command source when it unmounts', async () => {
    const { commands, root } = await mount();
    expect(commands.sources().map((s) => s.id)).toEqual(['shortcut-help']);
    await act(async () => root.unmount());
    expect(commands.sources()).toEqual([]);
  });
});
