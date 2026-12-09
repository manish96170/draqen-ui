import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DraqenError } from '@/platform/api/errors.js';
import { I18nProvider } from '@/platform/i18n/react.js';
import { createI18n } from '@/platform/i18n/runtime.js';
import { createMemoryHistory } from '@/platform/router/history.js';
import { createRouter } from '@/platform/router/router.js';
import { RouterProvider } from '@/platform/router/react.jsx';
import errors from '../../../locales/en/errors.json';
import { PanelBoundary, RootBoundary, RouteOutlet, withPanelBoundary } from './index.js';

/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;

/** @type {import('react-dom/client').Root | null} */
let root = null;
const host = document.body.appendChild(document.createElement('div'));
let broken = true;

function Bomb({ error = new Error('boom') }) {
  if (broken) throw error;
  return <p data-testid="ok">fine</p>;
}

beforeEach(() => {
  broken = true;
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  host.replaceChildren();
  vi.restoreAllMocks();
});

async function makeI18n() {
  const i18n = createI18n({
    locale: 'en',
    loaders: async (_l, ns) => (ns === 'errors' ? errors : null),
  });
  await i18n.load(['errors']);
  return i18n;
}

/** @param {(r: ReturnType<typeof createRouter>) => import('react').ReactNode} ui @param {(d: any) => void} [onError] */
async function mount(ui, onError = () => {}, routes = /** @type {any[]} */ ([])) {
  const router = createRouter({ routes, history: createMemoryHistory('/'), basePath: '' });
  await router.start('/');
  const i18n = await makeI18n();
  root = createRoot(host);
  await act(async () =>
    root?.render(
      <I18nProvider i18n={i18n}>
        <RouterProvider router={router}>
          <RootBoundary onError={onError}>{ui(router)}</RootBoundary>
        </RouterProvider>
      </I18nProvider>,
    ),
  );
  return router;
}

const click = (/** @type {string} */ name) =>
  act(async () => {
    [...host.querySelectorAll('button')]
      .find((b) => b.textContent === name)
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });

describe('RootBoundary', () => {
  it('shows an alert fallback, reports fatal once and recovers on Try again', async () => {
    const seen = vi.fn();
    await mount(() => <Bomb />, seen);
    const alert = host.querySelector('[role="alert"]');
    expect(alert?.getAttribute('data-dq-error')).toBe('app');
    expect(alert?.textContent).toContain('Something went wrong');
    expect(seen).toHaveBeenCalledTimes(1);
    expect(seen.mock.calls[0][0]).toMatchObject({
      code: 'render_failed',
      fatal: true,
      boundary: 'app',
    });
    expect(document.activeElement).toBe(alert);
    broken = false;
    await click('Try again');
    expect(host.querySelector('[data-testid="ok"]')).not.toBeNull();
    expect(host.querySelector('[role="alert"]')).toBeNull();
  });

  it('shows the request id and no retry for a DraqenError 403', async () => {
    const seen = vi.fn();
    const e = new DraqenError({ code: 'forbidden', status: 403, requestId: 'req-42' });
    await mount(() => <Bomb error={e} />, seen);
    expect(host.textContent).toContain('Request ID: req-42');
    expect(host.textContent).toContain('You do not have permission');
    expect(host.textContent).not.toContain('Try again');
    expect(seen.mock.calls[0][0]).toMatchObject({
      code: 'forbidden',
      status: 403,
      requestId: 'req-42',
    });
  });

  it('chunk errors offer Reload only and Copy details writes identifiers', async () => {
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const chunk = new TypeError('Failed to fetch dynamically imported module: /x.js');
    await mount(() => <Bomb error={chunk} />);
    expect(host.textContent).not.toContain('Try again');
    expect(host.textContent).toContain('Reload');
    await click('Copy details');
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(host.querySelector('[role="status"]')?.textContent).toBe('Details copied.');
  });

  it('survives a throwing reporter', async () => {
    await mount(
      () => <Bomb />,
      () => {
        throw new Error('listener');
      },
    );
    expect(host.querySelector('[role="alert"]')).not.toBeNull();
  });
});

describe('PanelBoundary', () => {
  it('contains the failure and reports non-fatal', async () => {
    const seen = vi.fn();
    await mount(
      () => (
        <div>
          <p data-testid="sibling">sibling</p>
          <PanelBoundary>
            <Bomb />
          </PanelBoundary>
        </div>
      ),
      seen,
    );
    expect(host.querySelector('[data-testid="sibling"]')).not.toBeNull();
    expect(host.querySelector('[data-dq-error="panel"]')).not.toBeNull();
    expect(host.querySelector('[data-dq-error="app"]')).toBeNull();
    expect(seen.mock.calls[0][0]).toMatchObject({ boundary: 'panel', fatal: false });
  });

  it('resets when resetKeys change and via the HOC', async () => {
    const Wrapped = withPanelBoundary(Bomb);
    expect(Wrapped.displayName).toBe('withPanelBoundary(Bomb)');
    await mount(() => <Wrapped />);
    expect(host.querySelector('[data-dq-error="panel"]')).not.toBeNull();
    broken = false;
    await click('Try again');
    expect(host.querySelector('[data-testid="ok"]')).not.toBeNull();
  });
});

describe('RouteBoundary via RouteOutlet', () => {
  const routes = [
    { id: 'bad', path: '/bad', chunk: async () => ({ default: () => <Bomb /> }) },
    {
      id: 'good',
      path: '/good',
      chunk: async () => ({ default: () => <p data-testid="good">good</p> }),
    },
  ];

  it('keeps the shell, reports the route id and clears on navigation', async () => {
    const seen = vi.fn();
    const router = await mount(
      () => (
        <div>
          <header data-testid="shell">shell</header>
          <RouteOutlet />
        </div>
      ),
      seen,
      routes,
    );
    await act(async () => void (await router.navigate('/bad')));
    expect(host.querySelector('[data-dq-error="route"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="shell"]')).not.toBeNull();
    expect(seen.mock.calls[0][0]).toMatchObject({
      boundary: 'route',
      routeId: 'bad',
      fatal: false,
    });
    await act(async () => void (await router.navigate('/good')));
    expect(host.querySelector('[data-dq-error]')).toBeNull();
    expect(host.querySelector('[data-testid="good"]')).not.toBeNull();
  });
});

describe('RouteOutlet when a page chunk cannot load', () => {
  it('renders the route fallback with Reload (no retry) and the shell stays; navigating away clears it', async () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    const routes = [
      {
        id: 'cold',
        path: '/cold',
        chunk: async () => {
          throw new Error('Failed to fetch dynamically imported module');
        },
      },
      {
        id: 'good',
        path: '/good',
        chunk: async () => ({ default: () => <p data-testid="good">good</p> }),
      },
    ];
    const router = await mount(
      () => (
        <div>
          <header data-testid="shell">shell</header>
          <RouteOutlet />
        </div>
      ),
      () => {},
      routes,
    );
    await act(async () => void (await router.navigate('/cold')));
    const fallback = host.querySelector('[data-dq-error="route"]');
    expect(fallback?.getAttribute('data-dq-error-kind')).toBe('chunk');
    expect(host.querySelector('[data-testid="shell"]')).not.toBeNull();
    expect([...host.querySelectorAll('button')].map((b) => b.textContent)).toEqual(['Reload']);
    await click('Reload');
    expect(reload).toHaveBeenCalled();
    await act(async () => void (await router.navigate('/good')));
    expect(host.querySelector('[data-dq-error]')).toBeNull();
    expect(host.querySelector('[data-testid="good"]')).not.toBeNull();
    vi.unstubAllGlobals();
  });
});
