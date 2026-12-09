import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory } from './history.js';
import { createRouter } from './router.js';
import {
  Link,
  Outlet,
  RouterProvider,
  useNavigate,
  useParams,
  useRoute,
  useSearchParams,
} from './react.jsx';

/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;

const Item = () => <p data-testid="item">item {useParams().key}</p>;
const prefetchData = vi.fn(async () => {});
const routes = [
  { id: 'home', path: '/', chunk: async () => ({ default: () => <p>home</p> }) },
  {
    id: 'item',
    path: '/items/:key',
    chunk: async () => ({ default: Item }),
    prefetch: { data: prefetchData },
  },
];

/** @type {{ unmount(): void } | null} */
let mounted = null;
const host = document.body.appendChild(document.createElement('div'));
afterEach(() => {
  mounted?.unmount();
  mounted = null;
  host.replaceChildren();
  vi.useRealTimers();
  prefetchData.mockClear();
});

/** @param {import('react').ReactNode} ui @param {string} [start] */
async function mount(ui, start = '/') {
  const router = createRouter({ routes, history: createMemoryHistory('/'), basePath: '/app' });
  await router.start(start);
  const root = createRoot(host);
  mounted = root;
  await act(async () => root.render(<RouterProvider router={router}>{ui}</RouterProvider>));
  return router;
}
const click = (/** @type {Element} */ el, /** @type {object} */ init = {}) =>
  act(
    async () =>
      void el.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init }),
      ),
  );

describe('Outlet and Link', () => {
  it('renders the committed page and navigates on click without a reload', async () => {
    const router = await mount(
      <>
        <Link to="/items/7?x=1">go</Link>
        <Outlet />
      </>,
    );
    const a = /** @type {HTMLAnchorElement} */ (host.querySelector('a'));
    expect(a.getAttribute('href')).toBe('/app/items/7?x=1');
    expect(host.querySelector('[data-dq-outlet]')?.textContent).toBe('home');
    await click(a);
    await act(async () => {
      await vi.waitFor(() => expect(router.getState().routeId).toBe('item'));
    });
    expect(host.querySelector('[data-testid=item]')?.textContent).toBe('item 7');
    expect(router.getState().search).toBe('?x=1');
  });

  it.each([
    ['meta key', { metaKey: true }],
    ['ctrl key', { ctrlKey: true }],
    ['shift key', { shiftKey: true }],
    ['middle button', { button: 1 }],
  ])('leaves a %s click to the browser', async (_n, init) => {
    const router = await mount(<Link to="/items/1">go</Link>);
    const a = /** @type {HTMLAnchorElement} */ (host.querySelector('a'));
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
    let handled = true;
    // Runs after React's handler: record whether it prevented default, then stop jsdom from "navigating".
    const probe = (/** @type {Event} */ e) => {
      handled = e.defaultPrevented;
      e.preventDefault();
    };
    document.addEventListener('click', probe);
    await act(async () => void a.dispatchEvent(ev));
    document.removeEventListener('click', probe);
    expect(handled).toBe(false);
    expect(router.getState().path).toBe('/');
  });

  it('leaves target=_blank alone and honours an onClick that prevents default', async () => {
    const router = await mount(
      <>
        <Link to="/items/1" target="_blank">
          blank
        </Link>
        <Link to="/items/2" onClick={(e) => e.preventDefault()}>
          stopped
        </Link>
      </>,
    );
    const stop = (/** @type {Event} */ e) => e.preventDefault();
    document.addEventListener('click', stop);
    for (const a of host.querySelectorAll('a')) await click(a);
    document.removeEventListener('click', stop);
    expect(router.getState().path).toBe('/');
  });

  it('leaves a download link alone and keeps the hash when navigating', async () => {
    const router = await mount(
      <>
        <Link to="/items/1" download>
          file
        </Link>
        <Link to="/items/2#notes">go</Link>
      </>,
    );
    const [dl, go] = [...host.querySelectorAll('a')];
    const stop = (/** @type {Event} */ e) => e.preventDefault();
    document.addEventListener('click', stop);
    await click(dl);
    expect(router.getState().path).toBe('/');
    expect(go.getAttribute('href')).toBe('/app/items/2#notes');
    await click(go);
    await act(async () => {
      await vi.waitFor(() => expect(router.getState().routeId).toBe('item'));
    });
    document.removeEventListener('click', stop);
    expect(router.getState().hash).toBe('#notes');
  });

  it('prefetches after the 150 ms hover intent, on focus and on touchstart, not when it leaves early', async () => {
    const router = await mount(<Link to="/items/3">go</Link>);
    const spy = vi.spyOn(router, 'prefetch');
    const a = /** @type {HTMLAnchorElement} */ (host.querySelector('a'));
    vi.useFakeTimers();
    await act(async () => void a.dispatchEvent(new MouseEvent('pointerover', { bubbles: true })));
    await act(async () => void a.dispatchEvent(new MouseEvent('pointerout', { bubbles: true })));
    await act(async () => vi.advanceTimersByTime(200));
    expect(spy).not.toHaveBeenCalled();
    await act(async () => void a.dispatchEvent(new MouseEvent('pointerover', { bubbles: true })));
    await act(async () => vi.advanceTimersByTime(149));
    expect(spy).not.toHaveBeenCalled();
    await act(async () => vi.advanceTimersByTime(2));
    expect(spy).toHaveBeenCalledWith('/items/3');
    await act(async () => void a.dispatchEvent(new FocusEvent('focusin', { bubbles: true })));
    expect(spy).toHaveBeenCalledTimes(2);
    await act(async () => void a.dispatchEvent(new TouchEvent('touchstart', { bubbles: true })));
    expect(spy).toHaveBeenCalledTimes(3);
  });

  it('prefetch={false} never prefetches', async () => {
    const router = await mount(
      <Link to="/items/3" prefetch={false}>
        go
      </Link>,
    );
    const spy = vi.spyOn(router, 'prefetch');
    await act(
      async () =>
        void host.querySelector('a')?.dispatchEvent(new FocusEvent('focusin', { bubbles: true })),
    );
    expect(spy).not.toHaveBeenCalled();
  });

  it('renders the slot for guard and notfound statuses, children while idle', async () => {
    const router = await mount(<Outlet slots={{ notfound: <p>nope</p> }} />, '/zzz');
    expect(host.textContent).toBe('nope');
    expect(host.querySelector('[data-dq-status]')?.getAttribute('data-dq-status')).toBe('notfound');
    await act(async () => {
      await router.navigate('/');
    });
    expect(host.textContent).toBe('home');
  });

  it('marks the outlet pending while a chunk loads', async () => {
    const slowRoutes = [
      { id: 'a', path: '/a', chunk: async () => ({ default: () => <p>a</p> }) },
      { id: 'b', path: '/b', chunk: () => new Promise(() => {}) },
    ];
    const router = createRouter({ routes: slowRoutes, history: createMemoryHistory('/') });
    await router.start('/a');
    const root = createRoot(host);
    mounted = root;
    await act(async () =>
      root.render(
        <RouterProvider router={router}>
          <Outlet />
        </RouterProvider>,
      ),
    );
    vi.useFakeTimers();
    void router.navigate('/b');
    await act(async () => vi.advanceTimersByTime(301));
    const outlet = host.querySelector('[data-dq-outlet]');
    expect(outlet?.hasAttribute('data-dq-pending')).toBe(true);
    expect(outlet?.textContent).toBe('a');
  });
});

describe('hooks', () => {
  it('useRoute, useNavigate and useSearchParams follow the router', async () => {
    /** @type {any} */
    let api = null;
    function Probe() {
      const route = useRoute();
      const navigate = useNavigate();
      const [params, setParams] = useSearchParams();
      api = { route, navigate, params, setParams };
      return null;
    }
    await mount(<Probe />);
    await act(async () => {
      await api.navigate('/items/5?layout=board');
    });
    expect(api.route.routeId).toBe('item');
    expect(api.params.get('layout')).toBe('board');
    await act(async () => {
      api.setParams({ layout: 'list', peek: 'DQ-1' }, { replace: true });
      await vi.waitFor(() => expect(api.route.search).toBe('?layout=list&peek=DQ-1'));
    });
    expect(api.route.search).toBe('?layout=list&peek=DQ-1');
    await act(async () => {
      api.setParams(new URLSearchParams());
      await vi.waitFor(() => expect(api.route.search).toBe(''));
    });
    expect(api.route.search).toBe('');
  });

  it('hooks outside a provider throw a clear error', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const Bad = () => {
      useRoute();
      return null;
    };
    expect(() => renderToStaticMarkup(<Bad />)).toThrow('RouterProvider');
    spy.mockRestore();
  });
});
