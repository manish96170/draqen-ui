import { expect, it, vi } from 'vitest';
import { classifyError } from '@/platform/errors/classify.js';
import * as implementation from './http.js';
import { createLazyHttp } from './lazy-http.js';
import { draqenBaseQuery } from './rtk-base.js';

it('returns a structured reload-required chunk error without retrying a cached failed import', async () => {
  const load = vi
    .fn()
    .mockRejectedValue(new TypeError('Failed to fetch dynamically imported module'));
  const http = createLazyHttp({}, load);
  const result = await draqenBaseQuery('/items', /** @type {any} */ ({ extra: { http } }), {});
  expect(result).toMatchObject({ error: { code: 'chunk_load_failed', status: 0 } });
  expect(classifyError(result.error)).toMatchObject({ kind: 'chunk', retryable: false });
  await expect(http.get('/items')).rejects.toMatchObject({ code: 'chunk_load_failed', status: 0 });
  expect(load).toHaveBeenCalledTimes(1);
  const afterReload = createLazyHttp(
    { transport: async () => ({ status: 200, headers: {}, body: 1 }) },
    async () => implementation,
  );
  await expect(afterReload.get('/items')).resolves.toBe(1);
});

it('waits for the current token and refreshes it after a 401', async () => {
  let supply = /** @type {(value: string) => void} */ (() => {});
  const token = new Promise((resolve) => {
    supply = resolve;
  });
  const getToken = vi.fn(({ forceRefresh } = {}) =>
    forceRefresh ? Promise.resolve('fresh') : token,
  );
  const transport = vi.fn(async (/** @type {import('./http.js').TransportRequest} */ req) => ({
    status: req.headers.authorization === 'Bearer fresh' ? 200 : 401,
    headers: {},
    body: 'ok',
  }));
  const http = createLazyHttp({ getToken, transport }, async () => implementation);
  const pending = http.get('/items');
  supply('current');
  await expect(pending).resolves.toBe('ok');
  expect(transport.mock.calls.map(([req]) => req.headers.authorization)).toEqual([
    'Bearer current',
    'Bearer fresh',
  ]);
  expect(getToken.mock.calls.map(([opts]) => opts.forceRefresh)).toEqual([false, true]);
});

it('documents that the lazy client invokes the token provider later than the eager client', async () => {
  let finish = /** @type {(m: typeof implementation) => void} */ (() => {});
  const load = () =>
    new Promise((resolve) => {
      finish = resolve;
    });
  const getToken = vi.fn(async () => null);
  const transport = async () => ({ status: 200, headers: {}, body: null });
  const eager = implementation.createHttp({ getToken, transport });
  const eagerRequest = eager.get('/eager');
  expect(getToken).toHaveBeenCalledTimes(1);
  const lazyRequest = createLazyHttp({ getToken, transport }, load).get('/lazy');
  expect(getToken).toHaveBeenCalledTimes(1);
  finish(implementation);
  await Promise.all([eagerRequest, lazyRequest]);
  expect(getToken).toHaveBeenCalledTimes(2);
});
