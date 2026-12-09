import { describe, expect, it, vi } from 'vitest';
import { DraqenError } from '../api/errors.js';
import { createTokenProvider } from './host-token.js';

describe('createTokenProvider', () => {
  it('returns null without a provider', async () => {
    expect(await createTokenProvider(null).getToken()).toBeNull();
  });

  it('shares one in-flight call and memoises until near expiry', async () => {
    let t = 0;
    const provider = vi.fn(async () => ({
      token: `t${provider.mock.calls.length}`,
      expiresAt: 100_000,
    }));
    const tp = createTokenProvider(provider, { now: () => t, skewMs: 10_000 });
    const [a, b] = await Promise.all([tp.getToken(), tp.getToken()]);
    expect([a, b]).toEqual(['t1', 't1']);
    expect(provider).toHaveBeenCalledTimes(1);
    t = 50_000;
    expect(await tp.getToken()).toBe('t1');
    t = 95_000;
    expect(await tp.getToken()).toBe('t2');
  });

  it('forceRefresh bypasses the cache and accepts a bare string', async () => {
    const provider = vi.fn(async () => 'plain');
    const tp = createTokenProvider(provider);
    await tp.getToken();
    await tp.getToken();
    expect(provider).toHaveBeenCalledTimes(1);
    await tp.getToken({ forceRefresh: true });
    expect(provider).toHaveBeenLastCalledWith({ forceRefresh: true });
    expect(provider).toHaveBeenCalledTimes(2);
  });

  /** @returns {{ promise: Promise<any>, resolve: (v: any) => void, reject: (e: any) => void }} */
  const deferred = () => {
    /** @type {any} */
    const d = {};
    d.promise = new Promise((res, rej) => ((d.resolve = res), (d.reject = rej)));
    return d;
  };

  it('a forced refresh during a plain load does not return the stale token', async () => {
    const calls = /** @type {{ forceRefresh: boolean, d: ReturnType<typeof deferred> }[]} */ ([]);
    const provider = vi.fn(({ forceRefresh }) => {
      const d = deferred();
      calls.push({ forceRefresh, d });
      return d.promise;
    });
    const tp = createTokenProvider(provider);
    const plain = tp.getToken();
    const forced = tp.getToken({ forceRefresh: true });
    expect(provider).toHaveBeenCalledTimes(2);
    expect(calls.map((c) => c.forceRefresh)).toEqual([false, true]);
    calls[1].d.resolve('new');
    expect(await forced).toBe('new');
    // the older load finishes last and must not overwrite the newer token in the cache
    calls[0].d.resolve('stale');
    expect(await plain).toBe('stale');
    expect(await tp.getToken()).toBe('new');
  });

  it('concurrent forced refreshes (several 401s) share one provider call', async () => {
    const provider = vi.fn(async () => 'fresh');
    const tp = createTokenProvider(provider);
    const out = await Promise.all([
      tp.getToken({ forceRefresh: true }),
      tp.getToken({ forceRefresh: true }),
      tp.getToken({ forceRefresh: true }),
    ]);
    expect(out).toEqual(['fresh', 'fresh', 'fresh']);
    expect(provider).toHaveBeenCalledTimes(1);
  });

  it('wraps a provider failure as DraqenError unauthenticated and recovers on the next call', async () => {
    const boom = new Error('host down');
    const provider = vi.fn().mockRejectedValueOnce(boom).mockResolvedValueOnce('ok');
    const tp = createTokenProvider(provider);
    const err = await tp.getToken().catch((e) => e);
    expect(err).toBeInstanceOf(DraqenError);
    expect(err).toMatchObject({ code: 'unauthenticated', status: 401, cause: boom });
    expect(await tp.getToken()).toBe('ok');
  });
});
