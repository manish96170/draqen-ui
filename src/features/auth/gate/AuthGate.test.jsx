import { StrictMode, act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider, StoreProvider, createHttp, createI18n, createStore } from '@/platform';
import en from '../../../../locales/en/auth.json';
import { AuthGate } from './AuthGate.jsx';
import { createSessionService } from './session-service.js';

/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;

/** @type {import('react-dom/client').Root | null} */
let root = null;
afterEach(() => {
  act(() => root?.unmount());
  root = null;
});

async function mount(/** @type {Parameters<typeof createSessionService>[0]} */ opts = {}) {
  const i18n = createI18n({ locale: 'en', loaders: async () => en });
  await i18n.load(['auth']);
  const auth = createSessionService(opts);
  const store = createStore({ http: createHttp({ getToken: auth.getToken }) });
  auth.bind(store);
  const host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() =>
    root?.render(
      <StrictMode>
        <StoreProvider store={store}>
          <I18nProvider i18n={i18n}>
            <AuthGate service={auth}>
              <p>the app</p>
            </AuthGate>
          </I18nProvider>
        </StoreProvider>
      </StrictMode>,
    ),
  );
  return { host, auth };
}
/** The screens are lazy chunks: wait for the heading. @param {HTMLElement} host @param {string} text */
const heading = (host, text) =>
  vi.waitFor(() => expect(host.querySelector('h1')?.textContent).toBe(text));
const flush = () => act(async () => void (await new Promise((r) => setTimeout(r, 50))));

describe('AuthGate', () => {
  it('shows loading, then sign-in, then the app, then signs out', async () => {
    const { host, auth } = await mount();
    await vi.waitFor(() => expect(host.querySelector('[role=status]')).not.toBeNull());
    await act(async () => void (await auth.start()));
    await heading(host, 'Sign in to Draqen');
    expect(document.activeElement).toBe(host.querySelector('h1'));
    expect(host.textContent).not.toContain('the app');

    const input = /** @type {HTMLInputElement} */ (host.querySelector('input'));
    expect(host.querySelector('label')?.getAttribute('for')).toBe(input.id);
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    const type = async (/** @type {string} */ v) => {
      await act(async () => {
        set?.call(input, v);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await act(async () => host.querySelector('form')?.requestSubmit());
    };
    await type('nope');
    expect(host.querySelector('[role=alert]')?.textContent).toMatch(/valid email/);
    await type('member@example.test');
    expect(host.textContent).toContain('the app');
    expect(host.textContent).toContain('Signed in as member@example.test');

    const out = [...host.querySelectorAll('button')].find((b) => b.textContent === 'Sign out');
    await act(async () => out?.click());
    await heading(host, 'Sign in to Draqen');
  });

  it('shows no-access for a user without a workspace', async () => {
    const { host, auth } = await mount();
    await act(async () => void (await auth.signIn('noaccess@example.test')));
    await heading(host, 'No access');
    expect(host.textContent).not.toContain('the app');
  });

  it('host mode: no sign-in form and no sign-out, retry when blocked', async () => {
    let token = /** @type {string | null} */ (null);
    const { host, auth } = await mount({ getHostProvider: () => async () => token });
    await act(async () => void (await auth.start()));
    await heading(host, 'Sign in required');
    expect(host.querySelector('input')).toBeNull();
    token = 'host-token';
    const retry = host.querySelector('button');
    await act(async () => retry?.click());
    await flush();
    expect(host.textContent).toContain('the app');
    expect([...host.querySelectorAll('button')].some((b) => b.textContent === 'Sign out')).toBe(
      false,
    );
  });
});
