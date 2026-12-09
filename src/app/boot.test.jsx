import { afterEach, describe, expect, it, vi } from 'vitest';

const root = { render: vi.fn(), unmount: vi.fn() };
const createRoot = vi.fn(() => root);
vi.mock('react-dom/client', () => ({ createRoot }));

const { boot } = await import('./boot.jsx');

afterEach(() => {
  document.body.replaceChildren();
  vi.clearAllMocks();
  createRoot.mockImplementation(() => root);
  root.unmount.mockReset();
});

const setup = () => {
  const rootEl = document.body.appendChild(document.createElement('div'));
  const appEl = rootEl.appendChild(document.createElement('div'));
  const layerEl = rootEl.appendChild(document.createElement('div'));
  const props = /** @type {any} */ ({
    mode: 'standalone',
    debug: false,
    theme: 'dark',
    density: null,
  });
  return {
    rootEl,
    appEl,
    layerEl,
    props,
    styleTarget: rootEl,
    mount: /** @type {const} */ ('light'),
  };
};

describe('boot().unmount', () => {
  it('unmounts React and disposes every style even when root.unmount throws', () => {
    const ctx = setup();
    const handle = boot(ctx);
    expect(ctx.rootEl.querySelectorAll('style')).toHaveLength(5);
    expect(ctx.rootEl.getAttribute('data-theme')).toBe('dark');
    root.unmount.mockImplementation(() => {
      throw new Error('boom');
    });
    expect(() => handle.unmount()).toThrow('boom');
    expect(ctx.rootEl.querySelectorAll('style')).toHaveLength(0);
  });

  it('stops following the OS theme after unmount', () => {
    const listeners = new Set();
    const mq = {
      matches: false,
      addEventListener: (/** @type {string} */ _t, /** @type {unknown} */ fn) => listeners.add(fn),
      removeEventListener: (/** @type {string} */ _t, /** @type {unknown} */ fn) =>
        listeners.delete(fn),
    };
    vi.stubGlobal('matchMedia', () => mq);
    const ctx = setup();
    ctx.props.theme = 'system';
    const handle = boot(ctx);
    expect(listeners.size).toBeGreaterThan(0);
    handle.unmount();
    expect(listeners.size).toBe(0);
    vi.unstubAllGlobals();
  });
});

describe('boot() wiring', () => {
  it('renders once i18n is ready, with lang and dir on the root and the router in the providers', async () => {
    const ctx = setup();
    const handle = boot(ctx);
    expect(root.render).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(root.render).toHaveBeenCalled());
    expect(ctx.rootEl.getAttribute('lang')).toMatch(/^en/);
    expect(ctx.rootEl.getAttribute('dir')).toBe('ltr');
    const tree = root.render.mock.calls[0][0];
    expect(tree.props.children.props.services.router).toBeTruthy();
    expect(tree.props.children.props.services.keymap).toBeTruthy();
    expect(tree.props.children.props.services.commands).toBeTruthy();
    expect(tree.props.children.props.i18n).toBeTruthy();
    handle.unmount();
  });

  it('re-renders on update and exposes the route, setRoute and navigate', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const ctx = setup();
    ctx.props = { ...ctx.props, mode: 'embedded', route: '/_example/1', basePath: '/w' };
    const handle = boot(ctx);
    await vi.waitFor(() => expect(root.render).toHaveBeenCalled());
    await vi.waitFor(() => expect(handle.route).toBe('/_example/1'));
    const seen = vi.fn();
    ctx.rootEl.addEventListener('draqen:navigate', (e) =>
      seen(/** @type {CustomEvent} */ (e).detail),
    );
    handle.setRoute('/_example/2');
    await vi.waitFor(() => expect(handle.route).toBe('/_example/2'));
    expect(seen).not.toHaveBeenCalled();
    handle.setRoute(null);
    expect(await handle.navigate('/_example/3', { replace: true })).toBe(true);
    expect(seen).toHaveBeenCalledWith(
      expect.objectContaining({ fullPath: '/w/_example/3', replace: true }),
    );
    const before = root.render.mock.calls.length;
    handle.update({ ...ctx.props, density: 'comfortable' });
    expect(root.render.mock.calls.length).toBe(before + 1);
    expect(ctx.rootEl.getAttribute('data-density')).toBe('comfortable');
    handle.unmount();
    warn.mockRestore();
  });

  it('unmount is idempotent and later calls are ignored (disposal window)', async () => {
    const ctx = setup();
    const handle = boot(ctx);
    handle.unmount();
    handle.unmount();
    expect(root.unmount).toHaveBeenCalledTimes(1);
    handle.update(ctx.props);
    handle.setRoute('/x');
    await new Promise((r) => setTimeout(r, 50));
    expect(root.render).not.toHaveBeenCalled();
    expect(ctx.rootEl.querySelectorAll('style')).toHaveLength(0);
  });

  it('a boot that throws midway disposes what it already installed', () => {
    const ctx = setup();
    createRoot.mockImplementation(() => {
      throw new Error('no root');
    });
    expect(() => boot(ctx)).toThrow('no root');
    expect(ctx.rootEl.querySelectorAll('style')).toHaveLength(0);
  });

  it('standalone mode uses the browser history under base-path', async () => {
    history.replaceState(null, '', '/app/_example/8');
    const ctx = setup();
    ctx.props = { ...ctx.props, basePath: '/app' };
    const handle = boot(ctx);
    await vi.waitFor(() => expect(handle.route).toBe('/_example/8'));
    await handle.navigate('/_example/9');
    expect(location.pathname).toBe('/app/_example/9');
    handle.unmount();
    history.replaceState(null, '', '/');
  });
});

describe('boot() when i18n fails to load', () => {
  it('emits a fatal draqen:error and renders a plain fallback', async () => {
    vi.resetModules();
    vi.doMock('@/platform/i18n/runtime.js', () => ({
      createI18n: () => ({ load: () => Promise.reject(new Error('no catalogue')), dispose() {} }),
    }));
    const { boot: bootFresh } = await import('./boot.jsx');
    const ctx = setup();
    const seen = vi.fn();
    ctx.rootEl.addEventListener('draqen:error', (e) => seen(/** @type {CustomEvent} */ (e).detail));
    bootFresh(ctx);
    await vi.waitFor(() => expect(seen).toHaveBeenCalled());
    expect(seen.mock.calls[0][0]).toMatchObject({ code: 'i18n_failed', fatal: true });
    const last = root.render.mock.calls.at(-1)?.[0];
    expect(last.props.role).toBe('alert');
    vi.doUnmock('@/platform/i18n/runtime.js');
  });
});
