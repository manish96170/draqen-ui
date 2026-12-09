import { describe, expect, it, vi } from 'vitest';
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
});
