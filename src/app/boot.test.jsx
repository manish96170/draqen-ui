import { afterEach, describe, expect, it, vi } from 'vitest';

const root = { render: vi.fn(), unmount: vi.fn() };
vi.mock('react-dom/client', () => ({ createRoot: () => root }));

const { boot } = await import('./boot.jsx');

afterEach(() => {
  document.body.replaceChildren();
  vi.clearAllMocks();
  root.unmount.mockReset();
});

const setup = () => {
  const rootEl = document.body.appendChild(document.createElement('div'));
  const appEl = rootEl.appendChild(document.createElement('div'));
  const layerEl = rootEl.appendChild(document.createElement('div'));
  const props = { mode: 'standalone', debug: false, theme: 'dark', density: null };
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
    expect(ctx.rootEl.querySelectorAll('style')).toHaveLength(3);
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
