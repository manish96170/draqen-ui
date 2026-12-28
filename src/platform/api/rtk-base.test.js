import { describe, expect, it, vi } from 'vitest';
import { draqenBaseQuery } from './rtk-base.js';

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
