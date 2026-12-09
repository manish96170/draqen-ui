// History backends (F26 9.4, 9.2.10). Embedded uses an in-memory stack (max 100) and never touches
// window.location; standalone uses the browser history under `basePath`. Locations are "/path?query".

export const MAX_HISTORY = 100;

/** @typedef {{ kind: 'memory' | 'browser', get(): string, push(to: string): void, replace(to: string): void,
 *   back(): void, forward(): void, canGo(delta: -1 | 1): boolean, listen(fn: (to: string) => void): () => void,
 *   setBase?(base: string): void }} History */

/** @param {string} [initial] @param {number} [max] @returns {History} */
export function createMemoryHistory(initial = '/', max = MAX_HISTORY) {
  let stack = [initial];
  let index = 0;
  /** @type {Set<(to: string) => void>} */
  const listeners = new Set();
  /** @param {number} delta */
  const go = (delta) => {
    const next = index + delta;
    if (next < 0 || next >= stack.length) return;
    index = next;
    for (const fn of [...listeners]) fn(stack[index]);
  };
  return {
    kind: 'memory',
    get: () => stack[index],
    push(to) {
      stack = [...stack.slice(0, index + 1), to].slice(-max);
      index = stack.length - 1;
    },
    replace(to) {
      stack[index] = to;
    },
    back: () => go(-1),
    forward: () => go(1),
    canGo: (delta) => index + delta >= 0 && index + delta < stack.length,
    listen(fn) {
      listeners.add(fn);
      return () => void listeners.delete(fn);
    },
  };
}

/** @param {string} pathname @param {string} base @returns {string | null} path below base, or null when outside it */
export function stripBase(pathname, base) {
  if (!base) return pathname || '/';
  if (pathname === base) return '/';
  return pathname.startsWith(base + '/') ? pathname.slice(base.length) : null;
}

/**
 * `onOutsideBase` is told when the address bar holds a pathname below no `base-path`; the location then
 * reads as "/" (the caller decides how loudly to report it).
 * @param {string} [basePath] "/app" style, no trailing slash @param {typeof globalThis} [win]
 * @param {{ onOutsideBase?: (pathname: string, base: string) => void }} [opts] @returns {History}
 */
export function createBrowserHistory(basePath = '', win = globalThis, opts = {}) {
  let base = basePath.replace(/\/+$/, '');
  /** @type {Set<(to: string) => void>} */
  const listeners = new Set();
  const get = () => {
    const { pathname, search, hash } = win.location;
    const inside = stripBase(pathname, base);
    if (inside === null) opts.onOutsideBase?.(pathname, base);
    return (inside ?? '/') + search + hash;
  };
  const onPop = () => {
    for (const fn of [...listeners]) fn(get());
  };
  let attached = false;
  return {
    kind: 'browser',
    get,
    setBase(next) {
      base = next.replace(/\/+$/, '');
    },
    push: (to) => win.history.pushState(null, '', base + to),
    replace: (to) => win.history.replaceState(null, '', base + to),
    back: () => win.history.back(),
    forward: () => win.history.forward(),
    canGo: () => true,
    listen(fn) {
      listeners.add(fn);
      if (!attached) {
        win.addEventListener('popstate', onPop);
        attached = true;
      }
      return () => {
        listeners.delete(fn);
        if (!listeners.size && attached) {
          win.removeEventListener('popstate', onPop);
          attached = false;
        }
      };
    },
  };
}
