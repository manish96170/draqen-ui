import { describe, expect, it, vi } from 'vitest';
import { draqenBaseQuery, withApiBase } from './rtk-base.js';

describe('draqenBaseQuery headers', () => {
  it('drops undefined headers and keeps defined ones', async () => {
    const request = vi.fn().mockResolvedValue({ ok: 1 });
    const extra = { http: { request } };
    const ctx = /** @type {any} */ ({ extra, signal: new AbortController().signal });
    await draqenBaseQuery(
      { url: '/x', method: 'POST', headers: { 'Idempotency-Key': undefined, 'X-A': 'b' } },
      ctx,
      {},
    );
    expect(request.mock.calls[0][1].headers).toEqual({ 'X-A': 'b' });
  });
});

describe('withApiBase', () => {
  it('prefixes the contract server URL once', () => {
    expect(withApiBase('/cycles')).toBe('/v1/cycles');
    expect(withApiBase('cycles')).toBe('/v1/cycles');
    expect(withApiBase('/v1/items')).toBe('/v1/items');
    expect(withApiBase('/v1')).toBe('/v1');
    expect(withApiBase('/v10/x')).toBe('/v1/v10/x');
  });

  it('sends generated, contract-relative urls to /v1', async () => {
    const request = vi.fn().mockResolvedValue(null);
    const ctx = /** @type {any} */ ({
      extra: { http: { request } },
      signal: new AbortController().signal,
    });
    await draqenBaseQuery({ url: '/cycles', params: { team_id: 't' } }, ctx, {});
    expect(request.mock.calls[0][0]).toBe('/v1/cycles');
  });
});
