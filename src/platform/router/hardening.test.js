import { describe, expect, it, vi } from 'vitest';
import { createBrowserHistory, createMemoryHistory } from './history.js';
import { compileRoutes, matchPath } from './match.js';
import { createRouter } from './router.js';

const route = (
  /** @type {string} */ id,
  /** @type {string} */ path,
  /** @type {object} */ x = {},
) => ({ id, path, chunk: vi.fn(async () => ({ default: () => null })), ...x });

describe('hash', () => {
  it('keeps the fragment through start, navigate, events and the host route', async () => {
    const emit = vi.fn();
    const history = createMemoryHistory('/doc/1?a=1#sec');
    const router = createRouter({
      routes: [route('doc', '/doc/:id')],
      history,
      emit,
      retryDelay: 0,
    });
    await router.start();
    expect(router.getState()).toMatchObject({ path: '/doc/1', search: '?a=1', hash: '#sec' });
    expect(history.get()).toBe('/doc/1?a=1#sec');
    await router.navigate('/doc/2#top');
    expect(history.get()).toBe('/doc/2#top');
    expect(emit).toHaveBeenLastCalledWith(expect.objectContaining({ path: '/doc/2#top' }));
    expect(await router.setHost('/doc/2#top')).toBe(false);
    expect(await router.setHost('/doc/2#other')).toBe(true);
    await router.revalidate();
    expect(router.getState().hash).toBe('#other');
  });

  it('a standalone start on a deep link does not drop the fragment from the address bar', async () => {
    const win = /** @type {any} */ ({
      location: { pathname: '/app/doc/9', search: '', hash: '#frag' },
      history: { pushState: vi.fn(), replaceState: vi.fn(), back: vi.fn(), forward: vi.fn() },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    const router = createRouter({
      routes: [route('doc', '/doc/:id')],
      history: createBrowserHistory('/app', win),
      basePath: '/app',
    });
    await router.start();
    expect(router.getState().hash).toBe('#frag');
    expect(win.history.replaceState).toHaveBeenCalledWith(null, '', '/app/doc/9#frag');
  });
});

describe('failed popstate navigation', () => {
  it('commits the location with a chunk_failed status and reports the error', async () => {
    const cold = route('cold', '/cold', {
      chunk: vi.fn(async () => {
        throw new Error('chunk');
      }),
    });
    const onError = vi.fn();
    const history = createMemoryHistory('/');
    const router = createRouter({
      routes: [route('home', '/'), route('other', '/other'), cold],
      history,
      onError,
      retryDelay: 0,
    });
    await router.start('/');
    await router.navigate('/other');
    history.push('/cold');
    history.back();
    await vi.waitFor(() => expect(history.get()).toBe('/other'));
    history.forward();
    await vi.waitFor(() =>
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ code: 'chunk_load_failed', routeId: 'cold' }),
      ),
    );
    await vi.waitFor(() => expect(router.getState().status).toBe('chunk_failed'));
    expect(history.get()).toBe('/cold');
    expect(router.getState()).toMatchObject({
      path: '/cold',
      routeId: 'cold',
      Page: null,
      pending: false,
    });
  });
});

describe('base-path after boot', () => {
  it('applies the new base to links and rewrites the address bar', async () => {
    const win = /** @type {any} */ ({
      location: { pathname: '/a/x', search: '', hash: '' },
      history: { pushState: vi.fn(), replaceState: vi.fn(), back: vi.fn(), forward: vi.fn() },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    const router = createRouter({
      routes: [route('x', '/x')],
      history: createBrowserHistory('/a', win),
      basePath: '/a',
    });
    await router.start();
    win.history.replaceState.mockClear();
    router.setBasePath('/b/');
    expect(router.href('/x')).toBe('/b/x');
    expect(win.history.replaceState).toHaveBeenCalledWith(null, '', '/b/x');
    router.setBasePath('/b');
    expect(win.history.replaceState).toHaveBeenCalledTimes(1);
  });
});

describe('base-path given by the host', () => {
  it('is normalised for links and events; a rejected value warns and counts as none', async () => {
    const emit = vi.fn();
    const router = createRouter({
      routes: [route('x', '/x')],
      history: createMemoryHistory('/'),
      basePath: 'app/',
      emit,
    });
    expect(router.href('/x')).toBe('/app/x');
    await router.start('/');
    await router.navigate('/x');
    expect(emit).toHaveBeenCalledWith(expect.objectContaining({ fullPath: '/app/x' }));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const bad = createRouter({
      routes: [],
      history: createMemoryHistory('/'),
      basePath: '//evil.example',
    });
    expect(bad.href('/x')).toBe('/x');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('//evil.example'));
    bad.setBasePath('x//y');
    expect(bad.href('/x')).toBe('/x');
    bad.setBasePath('/ok/');
    expect(bad.href('/x')).toBe('/ok/x');
    warn.mockRestore();
  });
});

describe('prefetch after dispose', () => {
  it('does nothing once disposed, also when disposal happens during the chunk load', async () => {
    const data = vi.fn(async () => {});
    /** @type {() => void} */
    let release = () => {};
    const slow = route('slow', '/slow', {
      prefetch: { data },
      chunk: () => new Promise((r) => (release = () => r({ default: () => null }))),
    });
    const router = createRouter({ routes: [slow], history: createMemoryHistory('/') });
    const pending = router.prefetch('/slow');
    router.dispose();
    release();
    await pending;
    await router.prefetch('/slow');
    expect(data).not.toHaveBeenCalled();
  });
});

describe('empty segments', () => {
  it('"/a//b" does not match "/a/b"', () => {
    const compiled = compileRoutes([route('ab', '/a/b'), route('p', '/p/:id')]);
    expect(matchPath(compiled, '/a/b')?.route.id).toBe('ab');
    expect(matchPath(compiled, '/a//b')).toBeNull();
    expect(matchPath(compiled, '/p//7')).toBeNull();
  });
});

describe('revalidate supersedes an in-flight navigation', () => {
  it('the slow navigation resolves false and never commits', async () => {
    /** @type {() => void} */
    let release = () => {};
    const slow = route('slow', '/slow', {
      chunk: () => new Promise((r) => (release = () => r({ default: () => null }))),
    });
    const emit = vi.fn();
    const router = createRouter({
      routes: [route('home', '/'), slow],
      history: createMemoryHistory('/'),
      emit,
      retryDelay: 0,
    });
    await router.start('/');
    const nav = router.navigate('/slow');
    const re = router.revalidate();
    expect(await re).toBe(true);
    release();
    expect(await nav).toBe(false);
    expect(router.getState()).toMatchObject({ path: '/', routeId: 'home' });
    expect(emit).not.toHaveBeenCalled();
  });
});
