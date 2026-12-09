import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory } from './history.js';
import { createRouter } from './router.js';

const Page = (/** @type {string} */ n) => Object.assign(() => null, { displayName: n });
const route = (
  /** @type {string} */ id,
  /** @type {string} */ path,
  /** @type {object} */ x = {},
) => ({
  id,
  path,
  chunk: vi.fn(async () => ({ default: Page(id) })),
  ...x,
});

/** @param {object} [o] */
function setup(o = {}) {
  const routes = /** @type {any[]} */ (
    /** @type {any} */ (o).routes ?? [
      route('home', '/'),
      route('issue', '/issues/:key', { title: (/** @type {any} */ p) => `Issue ${p.key}` }),
      route('team', '/team/:k/issues'),
    ]
  );
  const emit = vi.fn();
  const history = createMemoryHistory('/');
  const router = createRouter({ routes, history, emit, retryDelay: 0, ...o });
  return { router, emit, history, routes };
}

afterEach(() => vi.useRealTimers());

describe('navigate', () => {
  it('commits state and emits exactly one event with path, fullPath, replace, routeId, title', async () => {
    const { router, emit } = setup({ basePath: '/app' });
    await router.start('/');
    expect(emit).not.toHaveBeenCalled();
    expect(await router.navigate('/issues/DQ-1?peek=x')).toBe(true);
    expect(router.getState()).toMatchObject({
      path: '/issues/DQ-1',
      search: '?peek=x',
      routeId: 'issue',
      params: { key: 'DQ-1' },
      status: 'ok',
      title: 'Issue DQ-1',
    });
    expect(emit).toHaveBeenCalledTimes(1);
    expect(emit).toHaveBeenCalledWith({
      path: '/issues/DQ-1?peek=x',
      fullPath: '/app/issues/DQ-1?peek=x',
      replace: false,
      routeId: 'issue',
      title: 'Issue DQ-1',
    });
    await router.navigate('/team/a/issues', { replace: true });
    expect(emit).toHaveBeenLastCalledWith(expect.objectContaining({ replace: true }));
    expect(router.href('/x')).toBe('/app/x');
  });

  it('unknown paths give notfound with no page (no leak)', async () => {
    const { router, emit } = setup();
    await router.navigate('/nope');
    expect(router.getState()).toMatchObject({ status: 'notfound', Page: null, routeId: null });
    expect(emit).toHaveBeenCalledTimes(1);
  });

  it('ignores paths that do not start with "/" with a warning (RULE-9)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { router, emit } = setup();
    await router.start('/');
    expect(await router.navigate('issues/1')).toBe(false);
    expect(await router.setHost('//evil.example')).toBe(false);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(router.getState().path).toBe('/');
    expect(emit).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('the latest navigation wins when loads overlap', async () => {
    /** @type {() => void} */
    let release = () => {};
    const slow = route('slow', '/slow', {
      chunk: () => new Promise((r) => (release = () => r({ default: Page('slow') }))),
    });
    const { router, emit } = setup({ routes: [slow, route('fast', '/fast')] });
    const a = router.navigate('/slow');
    const b = await router.navigate('/fast');
    release();
    expect(await a).toBe(false);
    expect(b).toBe(true);
    expect(router.getState().routeId).toBe('fast');
    expect(emit).toHaveBeenCalledTimes(1);
  });

  it('keeps the previous page while loading and flags pending after 300 ms', async () => {
    vi.useFakeTimers();
    /** @type {() => void} */
    let release = () => {};
    const slow = route('slow', '/slow', {
      chunk: () => new Promise((r) => (release = () => r({ default: Page('slow') }))),
    });
    const { router } = setup({ routes: [route('home', '/'), slow] });
    await router.start('/');
    const before = router.getState().Page;
    const nav = router.navigate('/slow');
    await vi.advanceTimersByTimeAsync(299);
    expect(router.getState().pending).toBe(false);
    await vi.advanceTimersByTimeAsync(2);
    expect(router.getState()).toMatchObject({ pending: true, routeId: 'home' });
    expect(router.getState().Page).toBe(before);
    release();
    await nav;
    expect(router.getState()).toMatchObject({ pending: false, routeId: 'slow' });
  });

  it('retries a failed chunk once, then reports and shows the failure for that location; a later try reloads', async () => {
    const onError = vi.fn();
    let fails = 2;
    const flaky = route('flaky', '/flaky', {
      chunk: vi.fn(async () => {
        if (fails-- > 0) throw new Error('network');
        return { default: Page('flaky') };
      }),
    });
    const { router, emit, history } = setup({ routes: [route('home', '/'), flaky], onError });
    await router.start('/');
    expect(await router.navigate('/flaky')).toBe(false);
    expect(flaky.chunk).toHaveBeenCalledTimes(2);
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'chunk_load_failed', routeId: 'flaky' }),
    );
    expect(router.getState()).toMatchObject({
      routeId: 'flaky',
      status: 'chunk_failed',
      Page: null,
    });
    expect(history.get()).toBe('/flaky');
    expect(emit).toHaveBeenCalledTimes(1);
    expect(await router.navigate('/flaky')).toBe(true);
    expect(router.getState()).toMatchObject({ routeId: 'flaky', status: 'ok' });
    expect(router.getState().Page).not.toBeNull();
  });

  it('a single transient chunk failure is retried transparently', async () => {
    let fails = 1;
    const flaky = route('flaky', '/flaky', {
      chunk: async () => {
        if (fails-- > 0) throw new Error('blip');
        return { default: Page('flaky') };
      },
    });
    const { router } = setup({ routes: [flaky] });
    expect(await router.navigate('/flaky')).toBe(true);
  });
});

describe('host route and echo guard (RULE-2)', () => {
  it('setHost navigates without emitting, and equal values are a no-op', async () => {
    const { router, emit, history } = setup();
    await router.start('/');
    expect(await router.setHost('/issues/DQ-2')).toBe(true);
    expect(router.getState().routeId).toBe('issue');
    expect(history.get()).toBe('/issues/DQ-2');
    expect(await router.setHost('/issues/DQ-2')).toBe(false);
    expect(emit).not.toHaveBeenCalled();
  });

  it('internal navigation followed by the host echoing the same path emits once and is not repeated', async () => {
    const { router, emit } = setup();
    await router.start('/');
    await router.navigate('/issues/DQ-3');
    await router.setHost('/issues/DQ-3');
    expect(emit).toHaveBeenCalledTimes(1);
  });

  it('start() takes the initial route without emitting and replaces the first entry', async () => {
    const { router, emit, history } = setup();
    await router.start('/team/x/issues');
    expect(router.getState().routeId).toBe('team');
    expect(history.get()).toBe('/team/x/issues');
    expect(history.canGo(-1)).toBe(false);
    expect(emit).not.toHaveBeenCalled();
  });

  it('start() without a value reads the history location', async () => {
    const history = createMemoryHistory('/issues/DQ-9');
    const router = createRouter({ routes: [route('issue', '/issues/:key')], history });
    await router.start();
    expect(router.getState().params).toEqual({ key: 'DQ-9' });
  });
});

describe('back and forward', () => {
  it('follow the memory history and emit once each', async () => {
    const { router, emit } = setup();
    await router.start('/');
    await router.navigate('/issues/1');
    await router.navigate('/issues/2');
    emit.mockClear();
    expect(router.canGo(-1)).toBe(true);
    router.back();
    await vi.waitFor(() => expect(router.getState().params.key).toBe('1'));
    expect(emit).toHaveBeenCalledTimes(1);
    expect(emit).toHaveBeenCalledWith(
      expect.objectContaining({ replace: false, path: '/issues/1' }),
    );
    router.forward();
    await vi.waitFor(() => expect(router.getState().params.key).toBe('2'));
    expect(emit).toHaveBeenCalledTimes(2);
  });
});

describe('guards', () => {
  it('guard failures render status and no page; auth errors only for session and membership', async () => {
    const onAuthError = vi.fn();
    const gated = route('gated', '/gated', { guard: { atom: 'issue.read' } });
    const ctx = { authenticated: true, member: true, can: () => false };
    const { router, routes } = setup({
      routes: [gated, route('open', '/open')],
      guardContext: () => ctx,
      onAuthError,
    });
    await router.navigate('/gated');
    expect(router.getState()).toMatchObject({ status: 'forbidden', Page: null });
    expect(onAuthError).not.toHaveBeenCalled();
    expect(routes[0].chunk).not.toHaveBeenCalled();
    ctx.authenticated = false;
    await router.navigate('/open');
    expect(router.getState().status).toBe('unauthenticated');
    expect(onAuthError).toHaveBeenCalledWith({
      code: 'unauthenticated',
      status: 401,
      retryable: true,
    });
    ctx.authenticated = true;
    ctx.member = false;
    await router.navigate('/open');
    expect(onAuthError).toHaveBeenLastCalledWith(expect.objectContaining({ code: 'no_workspace' }));
  });
});

describe('prefetch', () => {
  it('loads the chunk once and the data once per location; skips guarded routes; never throws', async () => {
    const data = vi.fn(async () => {});
    const r = route('issue', '/issues/:key', { prefetch: { data } });
    const guarded = route('g', '/g', { guard: { atom: 'x' } });
    const { router } = setup({
      routes: [r, guarded],
      guardContext: () => ({ can: () => false }),
    });
    await router.prefetch('/issues/1');
    await router.prefetch('/issues/1');
    await router.prefetch('/issues/2');
    expect(r.chunk).toHaveBeenCalledTimes(1);
    expect(data).toHaveBeenCalledTimes(2);
    expect(data).toHaveBeenCalledWith({ key: '1' }, { search: '' });
    await router.prefetch('/g');
    expect(guarded.chunk).not.toHaveBeenCalled();
    await expect(router.prefetch('nope')).resolves.toBeUndefined();
    await expect(router.prefetch('/unknown')).resolves.toBeUndefined();
    await router.navigate('/issues/1');
    expect(r.chunk).toHaveBeenCalledTimes(1);
  });

  it('a failing prefetch is swallowed and retried next time', async () => {
    const data = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValue(undefined);
    const { router } = setup({ routes: [route('r', '/r', { prefetch: { data } })] });
    await router.prefetch('/r');
    await router.prefetch('/r');
    expect(data).toHaveBeenCalledTimes(2);
  });

  it('prefetches the route own chunks when idle after it loads', async () => {
    vi.useFakeTimers();
    const extra = vi.fn(async () => ({}));
    const { router } = setup({ routes: [route('r', '/r', { prefetch: { chunks: [extra] } })] });
    await router.navigate('/r');
    expect(extra).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(250);
    expect(extra).toHaveBeenCalledTimes(1);
  });
});

describe('setRoutes and dispose', () => {
  it('re-resolves the current location when late (dev) routes arrive', async () => {
    const { router } = setup({ routes: [] });
    await router.start('/late');
    expect(router.getState().status).toBe('notfound');
    await router.setRoutes([route('late', '/late')]);
    expect(router.getState()).toMatchObject({ status: 'ok', routeId: 'late' });
  });

  it('setRoutes before start does nothing', async () => {
    const { router } = setup({ routes: [] });
    expect(await router.setRoutes([route('a', '/a')])).toBe(false);
    expect(router.getState().status).toBe('idle');
  });

  it('dispose stops listening and drops subscribers; in-flight loads do not commit', async () => {
    /** @type {() => void} */
    let release = () => {};
    const slow = route('slow', '/slow', {
      chunk: () => new Promise((r) => (release = () => r({ default: Page('slow') }))),
    });
    const { router, history, emit } = setup({ routes: [slow] });
    const sub = vi.fn();
    router.subscribe(sub);
    await router.start('/nope');
    sub.mockClear();
    const nav = router.navigate('/slow');
    router.dispose();
    release();
    expect(await nav).toBe(false);
    history.push('/x');
    history.back();
    expect(sub).not.toHaveBeenCalled();
    expect(emit).not.toHaveBeenCalled();
  });
});
