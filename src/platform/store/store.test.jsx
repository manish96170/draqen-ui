import { act, memo } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { createHttp } from '../api/http.js';
import { api } from '../api/rtk-base.js';
import { createStore } from './create-store.js';
import { entitiesBatch, selectEntityById } from './entities.js';
import { StoreProvider, useEntity } from './react.js';
import { selectSessionStatus, sessionBlocked, sessionReady } from './session.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const mockHttp = (/** @type {any[]} */ replies) => {
  const queue = [...replies];
  const transport = vi.fn(async () => queue.shift());
  return { transport, http: createHttp({ transport, retryDelayMs: 0 }) };
};

describe('createStore', () => {
  it('makes an independent store per call (no singleton)', () => {
    const a = createStore();
    const b = createStore();
    a.dispatch(sessionReady({ memberType: 'staff' }));
    expect(selectSessionStatus(a.getState())).toBe('ready');
    expect(selectSessionStatus(b.getState())).toBe('booting');
    b.dispatch(sessionBlocked('blocked_auth'));
    expect(selectSessionStatus(b.getState())).toBe('blocked_auth');
  });

  it('injects reducers once and rejects a clashing key', () => {
    const store = /** @type {any} */ (createStore());
    store.injectReducer('issueList', (s = { n: 1 }) => s);
    expect(store.getState().issueList).toEqual({ n: 1 });
    expect(() => store.injectReducer('issueList', (s = {}) => s)).toThrow(/already mounted/);
    expect(() => store.injectReducer('session', (s = {}) => s)).toThrow(/already mounted/);
  });
});

describe('entitiesBatch', () => {
  it('applies upserts and removes for several types in one dispatch', () => {
    const store = /** @type {any} */ (createStore());
    store.dispatch(
      entitiesBatch({
        upserts: {
          issues: [
            { id: 'a', t: 1 },
            { id: 'b', t: 1 },
          ],
          labels: [{ id: 'l' }],
        },
      }),
    );
    store.dispatch(
      entitiesBatch({ upserts: { issues: [{ id: 'a', t: 2 }] }, removes: { issues: ['b'] } }),
    );
    const s = store.getState();
    expect(s.entities.issues.ids).toEqual(['a']);
    expect(selectEntityById(s, 'issues', 'a')).toMatchObject({ t: 2 });
    expect(s.entities.labels.ids).toEqual(['l']);
  });

  it('rejects an unknown entity type', () => {
    const store = /** @type {any} */ (createStore());
    expect(() => store.dispatch(entitiesBatch({ upserts: { isues: [{ id: '1' }] } }))).toThrow(
      /unknown entity type/,
    );
  });
});

describe('selector stability', () => {
  it('one changed row re-renders only that row', async () => {
    const store = /** @type {any} */ (createStore());
    const rows = Array.from({ length: 50 }, (_, i) => ({ id: `r${i}`, title: `t${i}` }));
    store.dispatch(entitiesBatch({ upserts: { issues: rows } }));
    /** @type {Record<string, number>} */
    const renders = {};
    const Row = memo(function Row(/** @type {{ id: string }} */ { id }) {
      const row = /** @type {any} */ (useEntity('issues', id));
      renders[id] = (renders[id] ?? 0) + 1;
      return <li>{row.title}</li>;
    });
    const host = document.createElement('div');
    const root = createRoot(host);
    await act(async () =>
      root.render(
        <StoreProvider store={store}>
          <ul>
            {rows.map((r) => (
              <Row key={r.id} id={r.id} />
            ))}
          </ul>
        </StoreProvider>,
      ),
    );
    expect(Object.values(renders).every((n) => n === 1)).toBe(true);
    await act(async () => {
      store.dispatch(entitiesBatch({ upserts: { issues: [{ id: 'r7', title: 'changed' }] } }));
    });
    expect(host.querySelectorAll('li')[7].textContent).toBe('changed');
    expect(renders.r7).toBe(2);
    expect(Object.entries(renders).filter(([id, n]) => id !== 'r7' && n !== 1)).toEqual([]);
    await act(async () => root.unmount());
  });
});

describe('RTK Query through the injected http client', () => {
  const items = api.injectEndpoints({
    endpoints: (b) => ({
      getItems: b.query({ query: () => ({ url: '/v1/items', params: { a: 1 } }) }),
    }),
    overrideExisting: true,
  });

  it('uses the store http client and maps errors to a serialisable shape', async () => {
    const { http, transport } = mockHttp([
      { status: 200, headers: {}, body: [{ id: 1 }] },
      { status: 403, headers: { 'x-request-id': 'r9' }, body: { code: 'forbidden' } },
    ]);
    const store = createStore({ http });
    const ok = await store.dispatch(items.endpoints.getItems.initiate(undefined));
    expect(ok.data).toEqual([{ id: 1 }]);
    expect(/** @type {any} */ (transport.mock.calls[0])[0].url).toBe('/v1/items?a=1');
    const bad = await store.dispatch(
      items.endpoints.getItems.initiate(undefined, { forceRefetch: true }),
    );
    expect(bad.error).toMatchObject({ code: 'forbidden', status: 403, requestId: 'r9' });
  });
});

describe('store teardown and cache isolation', () => {
  const probe = api.injectEndpoints({
    endpoints: (build) => ({
      probeValue: build.query({ query: (/** @type {string} */ id) => `/probe/${id}` }),
    }),
  });

  it('keeps RTK Query caches of two stores apart and dispose() clears only its own', async () => {
    const a = /** @type {any} */ (
      createStore({
        http: mockHttp([{ status: 200, headers: {}, body: { v: 'a' } }]).http,
      })
    );
    const b = /** @type {any} */ (
      createStore({
        http: mockHttp([{ status: 200, headers: {}, body: { v: 'b' } }]).http,
      })
    );
    await a.dispatch(probe.endpoints.probeValue.initiate('1'));
    expect(probe.endpoints.probeValue.select('1')(a.getState()).data).toEqual({ v: 'a' });
    expect(probe.endpoints.probeValue.select('1')(b.getState()).data).toBeUndefined();
    await b.dispatch(probe.endpoints.probeValue.initiate('1'));
    expect(probe.endpoints.probeValue.select('1')(b.getState()).data).toEqual({ v: 'b' });
    a.dispose();
    a.dispose();
    expect(probe.endpoints.probeValue.select('1')(a.getState()).data).toBeUndefined();
    expect(probe.endpoints.probeValue.select('1')(b.getState()).data).toEqual({ v: 'b' });
  });
});
