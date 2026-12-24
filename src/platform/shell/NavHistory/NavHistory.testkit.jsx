import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { UNSAFE_PortalProvider as PortalProvider } from 'react-aria/PortalProvider';
import { vi } from 'vitest';
import { I18nProvider } from '@/platform/i18n/react.js';
import { createI18n } from '@/platform/i18n/runtime.js';
import { createMemoryHistory } from '@/platform/router/history.js';
import { RouterProvider } from '@/platform/router/react.jsx';
import { createRouter } from '@/platform/router/router.js';
import shell from '../../../../locales/en/shell.json';
import { HistoryProvider } from '../history-context.jsx';
import { TopBar } from '../TopBar/TopBar.jsx';

/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;
globalThis.CSS ??= /** @type {any} */ ({});
globalThis.CSS.escape ??= (/** @type {string} */ v) => v.replace(/[^\w-]/g, '\\$&');

const Page = () => <p>page</p>;
export const routes = [
  { id: 'home', path: '/', title: () => 'Home', chunk: async () => ({ default: Page }) },
  {
    id: 'issue.detail',
    path: '/issues/:key',
    title: (/** @type {any} */ p) => p.key,
    chunk: async () => ({ default: Page }),
  },
  { id: 'other', path: '/other', title: () => 'Other', chunk: async () => ({ default: Page }) },
];
export const settle = () => act(async () => void (await new Promise((r) => setTimeout(r, 30))));
const raf = () =>
  act(async () => void (await new Promise((r) => requestAnimationFrame(() => r(undefined)))));

/** Mounts the real top bar inside the layer root; `into` is the node to render into (document body or a shadow root). */
export async function mountBar({ into = document.body, kv = undefined } = {}) {
  const i18n = createI18n({
    locale: 'en',
    loaders: async (_l, ns) => (ns === 'shell' ? shell : null),
  });
  await i18n.load(['shell']);
  const router = createRouter({ routes, history: createMemoryHistory('/'), basePath: '' });
  await router.start('/');
  const layer = into.appendChild(document.createElement('div'));
  layer.setAttribute('data-dq-layer-root', '');
  const host = into.appendChild(document.createElement('div'));
  const root = createRoot(host);
  await act(async () =>
    root.render(
      <PortalProvider getContainer={() => layer}>
        <I18nProvider i18n={i18n}>
          <RouterProvider router={router}>
            <HistoryProvider kv={kv}>
              <TopBar navId="n" navOpen={false} onToggleNav={vi.fn()} onSkip={vi.fn()} />
            </HistoryProvider>
          </RouterProvider>
        </I18nProvider>
      </PortalProvider>,
    ),
  );
  await vi.waitFor(
    () => {
      if (!into.querySelector('[data-dq-nav-history]')) throw new Error('history not loaded');
    },
    { timeout: 20000 },
  );
  await settle();
  const q = (/** @type {string} */ s) => into.querySelector(s);
  return { host, layer, router, q, root, raf };
}

export const key = (/** @type {Element} */ el, /** @type {string} */ k, init = {}) =>
  act(() => {
    for (const type of ['keydown', 'keyup'])
      el.dispatchEvent(
        new KeyboardEvent(type, {
          key: k,
          bubbles: true,
          cancelable: true,
          composed: true,
          ...init,
        }),
      );
  });
export const click = (/** @type {Element} */ el) =>
  act(() => {
    for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'])
      el.dispatchEvent(
        new MouseEvent(t, {
          bubbles: true,
          cancelable: true,
          button: 0,
          detail: 1,
          composed: true,
        }),
      );
  });
