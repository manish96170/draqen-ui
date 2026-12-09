import { describe, expect, it, vi } from 'vitest';
import { createMemoryHistory } from './history.js';
import { createRouter } from './router.js';

const route = (
  /** @type {string} */ id,
  /** @type {string} */ path,
  /** @type {object} */ x = {},
) => ({
  id,
  path,
  chunk: async () => ({ default: () => null }),
  ...x,
});

describe('revalidate', () => {
  it('re-runs the guards for the current location when the session changes', async () => {
    let ctx = /** @type {import('./guards.js').GuardContext} */ ({ authenticated: false });
    const onAuthError = vi.fn();
    const router = createRouter({
      routes: [route('home', '/'), route('admin', '/admin', { guard: { atom: 'a.b' } })],
      history: createMemoryHistory('/'),
      guardContext: () => ctx,
      onAuthError,
      retryDelay: 0,
    });
    expect(await router.revalidate()).toBe(false);
    await router.start('/admin');
    expect(router.getState().status).toBe('unauthenticated');
    expect(onAuthError).toHaveBeenCalledWith(expect.objectContaining({ code: 'unauthenticated' }));

    ctx = { authenticated: true, member: true, can: () => false };
    await router.revalidate();
    expect(router.getState().status).toBe('forbidden');

    ctx = { authenticated: true, member: true, can: () => true };
    await router.revalidate();
    expect(router.getState()).toMatchObject({ status: 'ok', path: '/admin' });
  });
});
