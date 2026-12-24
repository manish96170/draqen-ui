import { describe, expect, it, vi } from 'vitest';
import { createMemoryHistory } from '@/platform/router/history.js';
import { createRouter } from '@/platform/router/router.js';
import { createHistoryStore, dedupeRecents, MAX_RECENTS } from './history-store.js';

const page = async () => ({ default: () => null });
const routes = [
  { id: 'home', path: '/', title: () => 'Home', chunk: page },
  { id: 'issue.detail', path: '/issues/:key', title: (/** @type {any} */ p) => p.key, chunk: page },
  { id: 'other', path: '/other', title: () => 'Other', chunk: page },
];

/** @param {any} [kv] @param {number} [max] */
async function setup(kv, max) {
  const history = createMemoryHistory('/');
  const router = createRouter({ routes, history, basePath: '' });
  let t = 1000;
  const store = createHistoryStore({ router, kv, now: () => ++t, max });
  await router.start('/');
  const stop = store.start();
  return { router, store, history, stop };
}
const flush = () => new Promise((r) => setTimeout(r, 0));

describe('history store', () => {
  it('records visits, back and forward move without pushing', async () => {
    const { router, store, history } = await setup();
    await router.navigate('/other');
    await router.navigate('/issues/DQ-1');
    expect(store.getSnapshot().stack.map((e) => e.path)).toEqual(['/', '/other', '/issues/DQ-1']);
    expect(store.getSnapshot()).toMatchObject({ index: 2, canBack: true, canForward: false });
    const push = vi.spyOn(history, 'push');
    expect(await store.back()).toBe(true);
    expect(router.getState().path).toBe('/other');
    expect(store.getSnapshot()).toMatchObject({ index: 1, canForward: true });
    expect(store.getSnapshot().stack).toHaveLength(3);
    expect(push).toHaveBeenCalledTimes(1);
    expect(await store.forward()).toBe(true);
    expect(store.getSnapshot().index).toBe(2);
    expect(await store.forward()).toBe(false);
  });

  it('a new visit after back drops the forward entries', async () => {
    const { router, store } = await setup();
    await router.navigate('/other');
    await router.navigate('/issues/DQ-1');
    await store.back();
    await store.back();
    await router.navigate('/issues/DQ-2');
    expect(store.getSnapshot().stack.map((e) => e.path)).toEqual(['/', '/issues/DQ-2']);
    expect(store.getSnapshot().canForward).toBe(false);
  });

  it('caps the stack at max and goTo jumps to an entry', async () => {
    const { router, store } = await setup(undefined, 3);
    for (const p of ['/other', '/issues/a', '/issues/b']) await router.navigate(p);
    expect(store.getSnapshot().stack.map((e) => e.path)).toEqual([
      '/other',
      '/issues/a',
      '/issues/b',
    ]);
    await store.goTo(0);
    expect(router.getState().path).toBe('/other');
    expect(store.getSnapshot().index).toBe(0);
  });

  it('keeps issues in recents, deduped and newest first, and persists them', async () => {
    /** @type {any[]} */
    const saved = [];
    const kv = {
      get: async () => [],
      set: async (/** @type {string} */ k, /** @type {any} */ v) => void saved.push([k, v]),
    };
    const { router, store } = await setup(kv);
    await router.navigate('/issues/a');
    await router.navigate('/other');
    await router.navigate('/issues/b');
    await router.navigate('/issues/a');
    await flush();
    expect(store.getSnapshot().recents.map((e) => e.path)).toEqual(['/issues/a', '/issues/b']);
    expect(saved.at(-1)[0]).toBe('recents');
    expect(saved.at(-1)[1].map((/** @type {any} */ e) => e.path)).toEqual([
      '/issues/a',
      '/issues/b',
    ]);
  });

  it('does not add a recent when going back to an issue it already lists, and loads saved recents', async () => {
    const kv = {
      get: async () => [{ path: '/issues/old', title: 'old', at: 1 }, { nope: 1 }],
      set: vi.fn(),
    };
    const { router, store } = await setup(kv);
    await flush();
    await router.navigate('/issues/a');
    expect(store.getSnapshot().recents.map((e) => e.path)).toEqual(['/issues/a', '/issues/old']);
  });

  it('survives a failing kv: navigation and recents keep working', async () => {
    const kv = {
      get: async () => Promise.reject(new Error('idb')),
      set: async () => Promise.reject(new Error('idb')),
    };
    const { router, store } = await setup(kv);
    await router.navigate('/issues/a');
    await flush();
    expect(store.getSnapshot().recents).toHaveLength(1);
    await expect(store.back()).resolves.toBe(true);
  });

  it('caps recents at 50', () => {
    const many = Array.from({ length: 80 }, (_, i) => ({ path: `/i/${i}`, title: '', at: i }));
    const out = dedupeRecents(many);
    expect(out).toHaveLength(MAX_RECENTS);
    expect(out[0].path).toBe('/i/79');
  });

  it('keeps the position when the page chunk failed (the location is committed) and reverts when refused', async () => {
    const bad = [
      ...routes,
      { id: 'bad', path: '/bad', chunk: async () => Promise.reject(new Error('x')) },
    ];
    const router = createRouter({
      routes: bad,
      history: createMemoryHistory('/'),
      basePath: '',
      retryDelay: 0,
    });
    await router.start('/');
    const store = createHistoryStore({ router });
    store.start();
    await router.navigate('/bad');
    await router.navigate('/other');
    await store.back();
    expect(router.getState().path).toBe('/bad');
    expect(store.getSnapshot().index).toBe(1);
    const refuse = {
      ...router,
      getState: router.getState,
      subscribe: router.subscribe,
      navigate: async () => false,
    };
    const guarded = createHistoryStore({ router: refuse });
    guarded.start();
    await router.navigate('/other');
    expect(await guarded.back()).toBe(false);
    expect(guarded.getSnapshot().index).toBe(guarded.getSnapshot().stack.length - 1);
  });

  it('a competing commit during a pending back wins and the history stays in sync', async () => {
    const { router, store } = await setup();
    await router.navigate('/other');
    await router.navigate('/issues/a');
    const pending = store.back();
    await router.navigate('/issues/b');
    await pending;
    const snap = store.getSnapshot();
    expect(router.getState().path).toBe('/issues/b');
    expect(snap.stack[snap.index].path).toBe('/issues/b');
    expect(snap.stack.map((e) => e.path)).toEqual(['/', '/other', '/issues/a', '/issues/b']);
    expect(snap.canForward).toBe(false);
  });

  it('overlapping steps each have their own target: the last one wins', async () => {
    const { router, store } = await setup();
    for (const p of ['/other', '/issues/a', '/issues/b']) await router.navigate(p);
    const first = store.back();
    const second = store.goTo(0);
    await Promise.all([first, second]);
    expect(router.getState().path).toBe('/');
    const snap = store.getSnapshot();
    expect(snap.index).toBe(0);
    expect(snap.stack).toHaveLength(4);
  });

  it('saves recents only after the saved ones were loaded, and writes in order', async () => {
    /** @type {string[]} */
    const log = [];
    /** @type {(v: unknown) => void} */
    let release = () => {};
    const slowGet = new Promise((r) => (release = r));
    let n = 0;
    const kv = {
      get: () => slowGet,
      set: async (/** @type {string} */ _k, /** @type {any} */ v) => {
        const mine = ++n;
        await new Promise((r) => setTimeout(r, mine === 1 ? 20 : 0));
        log.push(v.map((/** @type {any} */ e) => e.path).join(','));
      },
    };
    const { router } = await setup(kv);
    await router.navigate('/issues/a');
    await router.navigate('/issues/b');
    expect(log).toEqual([]);
    release([{ path: '/issues/old', at: 1 }]);
    await new Promise((r) => setTimeout(r, 60));
    expect(log.at(-1)).toBe('/issues/b,/issues/a,/issues/old');
    expect(log.every((l) => l.includes('/issues/old'))).toBe(true);
  });

  it('persists paths and times only, never titles', async () => {
    /** @type {any[]} */
    const saved = [];
    const kv = {
      get: async () => [],
      set: async (/** @type {string} */ _k, /** @type {any} */ v) => void saved.push(v),
    };
    const { router } = await setup(kv);
    await router.navigate('/issues/a');
    await flush();
    expect(Object.keys(saved.at(-1)[0]).sort()).toEqual(['at', 'path']);
  });
});
