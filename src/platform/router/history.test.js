import { describe, expect, it, vi } from 'vitest';
import {
  createBrowserHistory,
  createMemoryHistory,
  normalizeBasePath,
  parseBasePath,
  stripBase,
} from './history.js';

describe('memory history', () => {
  it('pushes, replaces, goes back and forward, and notifies on back and forward only', () => {
    const h = createMemoryHistory('/');
    const seen = vi.fn();
    h.listen(seen);
    h.push('/a');
    h.push('/b?x=1');
    h.replace('/c');
    expect(h.get()).toBe('/c');
    h.back();
    expect(seen).toHaveBeenLastCalledWith('/a');
    expect(h.canGo(1)).toBe(true);
    h.forward();
    expect(seen).toHaveBeenLastCalledWith('/c');
    h.forward();
    expect(seen).toHaveBeenCalledTimes(2);
    expect(h.canGo(1)).toBe(false);
  });

  it('push after back drops the forward entries and the stack is capped at 100', () => {
    const h = createMemoryHistory('/');
    h.push('/a');
    h.back();
    h.push('/b');
    expect(h.canGo(1)).toBe(false);
    for (let i = 0; i < 150; i++) h.push(`/p${i}`);
    let steps = 0;
    while (h.canGo(-1)) {
      h.back();
      steps += 1;
    }
    expect(steps).toBe(99);
  });

  it('unsubscribes', () => {
    const h = createMemoryHistory('/');
    const fn = vi.fn();
    h.listen(fn)();
    h.push('/a');
    h.back();
    expect(fn).not.toHaveBeenCalled();
  });
});

describe('browser history', () => {
  it('prefixes the base path and strips it from the location', () => {
    const win = /** @type {any} */ ({
      location: { pathname: '/app/team/x', search: '?q=1', hash: '' },
      history: { pushState: vi.fn(), replaceState: vi.fn(), back: vi.fn(), forward: vi.fn() },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    const h = createBrowserHistory('/app/', win);
    expect(h.get()).toBe('/team/x?q=1');
    h.push('/y');
    h.replace('/z');
    expect(win.history.pushState).toHaveBeenCalledWith(null, '', '/app/y');
    expect(win.history.replaceState).toHaveBeenCalledWith(null, '', '/app/z');
    const fn = vi.fn();
    const off = h.listen(fn);
    h.listen(() => {});
    const onPop = win.addEventListener.mock.calls[0][1];
    expect(win.addEventListener).toHaveBeenCalledTimes(1);
    onPop();
    expect(fn).toHaveBeenCalledWith('/team/x?q=1');
    off();
    expect(win.removeEventListener).not.toHaveBeenCalled();
  });

  it('keeps the hash, reports a pathname outside the base and applies a new base', () => {
    const win = /** @type {any} */ ({
      location: { pathname: '/app/doc', search: '?q=1', hash: '#sec-2' },
      history: { pushState: vi.fn(), replaceState: vi.fn(), back: vi.fn(), forward: vi.fn() },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    const onOutsideBase = vi.fn();
    const h = createBrowserHistory('/app', win, { onOutsideBase });
    expect(h.get()).toBe('/doc?q=1#sec-2');
    expect(onOutsideBase).not.toHaveBeenCalled();
    win.location.pathname = '/other/doc';
    expect(h.get()).toBe('/?q=1#sec-2');
    expect(onOutsideBase).toHaveBeenCalledWith('/other/doc', '/app');
    h.setBase?.('/other/');
    h.push('/x#h');
    expect(win.history.pushState).toHaveBeenCalledWith(null, '', '/other/x#h');
  });

  it('reports an outside pathname once, again when it changes or after coming back inside', () => {
    const win = /** @type {any} */ ({
      location: { pathname: '/other', search: '', hash: '' },
      history: { pushState: vi.fn(), replaceState: vi.fn(), back: vi.fn(), forward: vi.fn() },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    const onOutsideBase = vi.fn();
    const h = createBrowserHistory('/app', win, { onOutsideBase });
    h.get();
    h.get();
    h.get();
    expect(onOutsideBase).toHaveBeenCalledTimes(1);
    win.location.pathname = '/elsewhere';
    h.get();
    expect(onOutsideBase).toHaveBeenCalledTimes(2);
    win.location.pathname = '/app/x';
    h.get();
    win.location.pathname = '/elsewhere';
    h.get();
    expect(onOutsideBase).toHaveBeenCalledTimes(3);
  });

  it('normalises the base given to the history', () => {
    const win = /** @type {any} */ ({
      location: { pathname: '/app/x', search: '', hash: '' },
      history: { pushState: vi.fn(), replaceState: vi.fn() },
    });
    const h = createBrowserHistory('app/', win);
    expect(h.get()).toBe('/x');
    h.push('/y');
    expect(win.history.pushState).toHaveBeenCalledWith(null, '', '/app/y');
    const bad = createBrowserHistory('//evil.example', win);
    bad.push('/y');
    expect(win.history.pushState).toHaveBeenLastCalledWith(null, '', '/y');
  });

  it('stripBase', () => {
    expect(stripBase('/app', '/app')).toBe('/');
    expect(stripBase('/app/x', '/app')).toBe('/x');
    expect(stripBase('/application', '/app')).toBeNull();
    expect(stripBase('/x', '')).toBe('/x');
    expect(stripBase('', '')).toBe('/');
  });
});

describe('base-path normalisation', () => {
  it.each([
    [undefined, ''],
    [null, ''],
    [42, ''],
    ['', ''],
    ['/', ''],
    ['///', ''],
    ['  /app  ', '/app'],
    ['/app', '/app'],
    ['/app/', '/app'],
    ['/app//', '/app'],
    ['app', '/app'],
    ['app/', '/app'],
    ['/a/b/', '/a/b'],
  ])('%j gives %j', (raw, expected) => {
    expect(parseBasePath(raw)).toBe(expected);
    expect(normalizeBasePath(raw)).toBe(expected);
  });

  it.each(['//x', '//x/y', '/a//b', '/a/./b', '/a/../b', '/..', '/a?x=1', '/a#h', '/a\\b'])(
    'rejects %j',
    (raw) => {
      expect(parseBasePath(raw)).toBeNull();
      expect(normalizeBasePath(raw)).toBe('');
    },
  );
});
