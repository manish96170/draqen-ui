import { describe, expect, it, vi } from 'vitest';
import * as implementation from './http.js';
import { createLazyHttp } from './lazy-http.js';

describe('lazy HTTP', () => {
  it('loads once for concurrent requests and keeps methods and options', async () => {
    const load = vi.fn(async () => implementation);
    const transport = vi.fn(async (/** @type {import('./http.js').TransportRequest} */ _req) => ({
      status: 200,
      headers: {},
      body: 'ok',
    }));
    const http = createLazyHttp({ transport, newRequestId: () => 'id' }, load);
    expect(load).not.toHaveBeenCalled();
    await expect(Promise.all([http.get('/a'), http.post('/b', { value: 1 })])).resolves.toEqual([
      'ok',
      'ok',
    ]);
    expect(load).toHaveBeenCalledOnce();
    expect(transport.mock.calls.map(([r]) => [r.method, r.url, r.body])).toEqual([
      ['GET', '/a', undefined],
      ['POST', '/b', '{"value":1}'],
    ]);
  });

  it('aborts promptly while loading without sending a request', async () => {
    let finish = /** @type {(m: typeof implementation) => void} */ (() => {});
    const load = () =>
      new Promise((resolve) => {
        finish = resolve;
      });
    const transport = vi.fn(async () => ({ status: 200, headers: {}, body: null }));
    const http = createLazyHttp({ transport }, load);
    const controller = new AbortController();
    const pending = http.get('/a', { signal: controller.signal });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    finish(implementation);
    await Promise.resolve();
    expect(transport).not.toHaveBeenCalled();
    await expect(http.get('/b')).resolves.toBeNull();
  });

  it('keeps a failed module load until reload', async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(implementation);
    const http = createLazyHttp(
      { transport: async () => ({ status: 200, headers: {}, body: 1 }) },
      load,
    );
    await expect(http.get('/a')).rejects.toThrow('offline');
    await expect(http.get('/a')).rejects.toMatchObject({ code: 'chunk_load_failed' });
    expect(load).toHaveBeenCalledTimes(1);
  });
});
