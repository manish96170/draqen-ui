import { describe, expect, it, vi } from 'vitest';
import { createBreakpointStore } from './breakpoint-store.js';
import { bpOf } from './useBreakpoint.js';

/** A ResizeObserver whose callback the test calls. */
function fakeRO() {
  /** @type {((entries: any[]) => void) | null} */
  let cb = null;
  const disconnect = vi.fn();
  class RO {
    /** @param {(entries: any[]) => void} fn */
    constructor(fn) {
      cb = fn;
    }
    observe() {}
    disconnect = disconnect;
  }
  return {
    RO: /** @type {any} */ (RO),
    disconnect,
    resize: (/** @type {number} */ w) => cb?.([{ contentRect: { width: w } }]),
  };
}

describe('bpOf (container width, design-system 6.10)', () => {
  it.each([
    [320, 'phone'],
    [639, 'phone'],
    [640, 'tablet'],
    [1023, 'tablet'],
    [1024, 'desktop'],
    [2000, 'desktop'],
  ])('%i px is %s', (w, bp) => expect(bpOf(w)).toBe(bp));

  it('treats a width of 0 (not laid out) as unknown', () => {
    expect(bpOf(0)).toBeNull();
    expect(bpOf(Number.NaN)).toBeNull();
  });
});

/** @param {HTMLElement} el @param {number} w */
const sized = (el, w) =>
  Object.defineProperty(el, 'getBoundingClientRect', {
    value: () => ({ width: w }),
    configurable: true,
  });

describe('createBreakpointStore', () => {
  it('without ResizeObserver a window resize re-measures the container', () => {
    const root = sized(document.createElement('div'), 500);
    const store = createBreakpointStore(root, { RO: undefined, IO: undefined, win: window });
    const stop = store.start();
    expect(store.get()).toBe('phone');
    sized(root, 800);
    window.dispatchEvent(new Event('resize'));
    expect(store.get()).toBe('tablet');
    sized(root, 1500);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(root.getAttribute('data-bp')).toBe('desktop');
    stop();
    sized(root, 300);
    window.dispatchEvent(new Event('resize'));
    expect(store.get()).toBe('desktop');
  });

  it('a root that mounted hidden is measured when it becomes visible', () => {
    const root = sized(document.createElement('div'), 0);
    const hook = { notify: () => {} };
    class IO {
      /** @param {() => void} fn */
      constructor(fn) {
        hook.notify = fn;
      }
      observe() {}
      disconnect() {}
    }
    const store = createBreakpointStore(root, { RO: undefined, IO: /** @type {any} */ (IO) });
    store.start();
    expect(store.get()).toBe('desktop');
    sized(root, 400);
    hook.notify();
    expect(store.get()).toBe('phone');
  });

  it('reads the root width at once, sets data-bp and follows ResizeObserver, not the window', () => {
    const root = document.createElement('div');
    Object.defineProperty(root, 'clientWidth', { value: 500, configurable: true });
    const { RO, resize, disconnect } = fakeRO();
    const store = createBreakpointStore(root, { RO, IO: undefined });
    expect(store.get()).toBe('phone');
    const seen = vi.fn();
    store.subscribe(seen);
    const stop = store.start();
    expect(root.getAttribute('data-bp')).toBe('phone');
    resize(700);
    expect(store.get()).toBe('tablet');
    expect(root.getAttribute('data-bp')).toBe('tablet');
    resize(900);
    expect(seen).toHaveBeenCalledTimes(1);
    resize(1200);
    expect(root.getAttribute('data-bp')).toBe('desktop');
    resize(0);
    expect(store.get()).toBe('desktop');
    stop();
    expect(disconnect).toHaveBeenCalled();
  });

  it('is desktop before layout and without ResizeObserver', () => {
    const root = document.createElement('div');
    const store = createBreakpointStore(root, { RO: undefined, IO: undefined });
    expect(store.get()).toBe('desktop');
    expect(() => store.start()()).not.toThrow();
    expect(root.getAttribute('data-bp')).toBe('desktop');
  });
});
