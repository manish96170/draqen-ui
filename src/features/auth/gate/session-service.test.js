import { describe, expect, it, vi } from 'vitest';
import { createHttp, createStore } from '@/platform';
import { guardContextOf } from '@/app/boot-services.js';
import { createSessionService } from './session-service.js';

/** @param {Parameters<typeof createSessionService>[0]} [o] */
function setup(o) {
  const auth = createSessionService(o);
  const store = createStore({ http: createHttp({ getToken: auth.getToken, retryDelayMs: 0 }) });
  auth.bind(store);
  const status = () => store.getState().session.status;
  return { auth, store, status };
}

describe('mock session', () => {
  it('starts signed out with no token, signs in, then out', async () => {
    const { auth, status, store } = setup();
    await auth.start();
    expect(status()).toBe('signed_out');
    expect(await auth.getToken()).toBeNull();
    expect(await auth.signIn('not an email')).toBe(false);
    expect(await auth.signIn('Admin@Example.test')).toBe(true);
    expect(status()).toBe('ready');
    expect(store.getState().session.permissions).toEqual(['workspace.admin', 'admin.access']);
    expect(await auth.getToken()).toMatch(/^mock-token-/);
    await auth.signOut();
    expect(status()).toBe('signed_out');
    expect(await auth.getToken()).toBeNull();
  });

  it('a user without a workspace gets no_access', async () => {
    const { auth, status } = setup();
    await auth.signIn('noaccess@example.test');
    expect(status()).toBe('no_access');
  });

  it('http sends the bearer token and refreshes once on 401', async () => {
    const seen = /** @type {string[]} */ ([]);
    const transport = vi.fn(async (/** @type {any} */ req) => {
      seen.push(req.headers.authorization);
      return seen.length === 1
        ? { status: 401, headers: {}, body: null }
        : { status: 200, headers: {}, body: { ok: true } };
    });
    const auth = createSessionService();
    await auth.signIn('member@example.test');
    const http = createHttp({ transport, getToken: auth.getToken });
    expect(await http.get('/v1/me')).toEqual({ ok: true });
    expect(seen).toEqual(['Bearer mock-token-1', 'Bearer mock-token-2']);
  });

  it('expire ends the session', async () => {
    const { auth, status } = setup();
    await auth.signIn('member@example.test');
    auth.expire();
    expect(status()).toBe('signed_out');
    expect(await auth.getToken()).toBeNull();
  });
});

describe('host token provider', () => {
  it('uses the host token and is blocked when the host has none', async () => {
    const provider = vi.fn(async ({ forceRefresh }) => (forceRefresh ? 'host-2' : 'host-1'));
    const { auth, status } = setup({ getHostProvider: () => provider });
    await auth.start();
    expect(status()).toBe('ready');
    expect(await auth.getToken()).toBe('host-1');
    expect(await auth.getToken({ forceRefresh: true })).toBe('host-2');
    expect(await auth.signIn('member@example.test')).toBe(false);
    expect(auth.hostManaged()).toBe(true);
    auth.expire();
    expect(status()).toBe('blocked_auth');

    const none = setup({ getHostProvider: () => async () => null });
    await none.auth.start();
    expect(none.status()).toBe('blocked_auth');
  });

  it('start again after the host swaps its provider', async () => {
    /** @type {any} */ let provider = async () => null;
    const { auth, status } = setup({ getHostProvider: () => provider });
    await auth.start();
    expect(status()).toBe('blocked_auth');
    provider = async () => 'late';
    await auth.start();
    expect(status()).toBe('ready');
  });
});

describe('guardContextOf', () => {
  it('maps the session slice to guard hints', async () => {
    const { auth, store } = setup();
    const ctx = guardContextOf(store);
    expect(ctx()).toEqual({});
    await auth.start();
    expect(ctx().authenticated).toBe(false);
    await auth.signIn('admin@example.test');
    expect(ctx()).toMatchObject({ authenticated: true, member: true, memberType: 'admin' });
    expect(ctx().can?.('workspace.admin')).toBe(true);
    expect(ctx().can?.('other')).toBe(false);
    await auth.signIn('noaccess@example.test');
    expect(ctx().member).toBe(false);
  });
});
