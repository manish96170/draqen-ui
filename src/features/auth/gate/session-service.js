// Session service (F01-U20): owns the bearer token source and keeps the `session` slice in step with it.
// With a host `tokenProvider` the host owns the session (token, no sign-in screen, no sign-out); without
// one the in-memory mock provider is the identity source. Nothing is stored: a reload signs out.
import { createTokenProvider, sessionBlocked, sessionReady } from '@/platform';

/** @typedef {import('./mock-provider.js').Profile} Profile */
/** @typedef {ReturnType<typeof import('./mock-provider.js').createMockProvider>} MockProvider */
/** @typedef {{ getToken(o?: { forceRefresh?: boolean }): Promise<string | null>,
 *   hostManaged(): boolean, bind(store: { dispatch: Function }): void, start(): Promise<void>,
 *   signIn(email: string): Promise<boolean>, signOut(): Promise<void>, expire(): void }} SessionService */

/** The wrapper is rebuilt when the host swaps its provider, so a stale cached token is never reused. @param {() => any} getProvider */
function hostTokens(getProvider) {
  let wrapped = { provider: getProvider() ?? null, tokens: createTokenProvider(getProvider()) };
  return () => {
    const provider = getProvider() ?? null;
    if (provider !== wrapped.provider)
      wrapped = { provider, tokens: createTokenProvider(provider) };
    return wrapped.tokens;
  };
}

/** The mock loads on first use, so a build that swaps in the real API drops it. @returns {() => Promise<MockProvider>} */
function lazyMock() {
  /** @type {Promise<MockProvider> | null} */
  let loaded = null;
  return () => (loaded ??= import('./mock-provider.js').then((m) => m.createMockProvider()));
}

/** @param {ReturnType<typeof createTokenProvider> | null} host @param {() => Promise<MockProvider>} mock */
async function currentProfile(host, mock) {
  if (!host) return (await mock()).me();
  const token = await host.getToken();
  return token ? (await mock()).me(token) : null;
}

/** @param {{ dispatch: Function }} store @param {Profile | null} profile @param {'blocked_auth' | 'signed_out'} none */
function dispatchProfile(store, profile, none) {
  if (!profile) store.dispatch(sessionBlocked(none));
  else if (!profile.workspace) store.dispatch(sessionBlocked('no_access'));
  else store.dispatch(sessionReady(profile));
}

/**
 * @param {{ getHostProvider?: () => import('@/platform/host/host-token.js').TokenProvider | null | undefined,
 *   mock?: MockProvider }} [options]
 * @returns {SessionService}
 */
export function createSessionService({ getHostProvider = () => null, mock } = {}) {
  const loadMock = mock ? () => Promise.resolve(mock) : lazyMock();
  /** @type {{ dispatch: Function } | null} */
  let store = null;
  let run = 0;
  const tokens = hostTokens(getHostProvider);
  const hostManaged = () => !!getHostProvider();
  const blocked = () => (hostManaged() ? 'blocked_auth' : 'signed_out');

  /** @param {Profile | null} profile */
  const apply = (profile) => store && dispatchProfile(store, profile, blocked());

  return {
    getToken: (o) => (hostManaged() ? tokens().getToken(o) : loadMock().then((m) => m.getToken(o))),
    hostManaged,
    bind(next) {
      store = next;
    },
    async start() {
      const mine = ++run;
      const profile = await currentProfile(hostManaged() ? tokens() : null, loadMock);
      if (mine === run) apply(profile);
    },
    async signIn(email) {
      if (hostManaged()) return false;
      const profile = await (await loadMock()).signIn(email);
      run += 1;
      if (profile) apply(profile);
      return !!profile;
    },
    async signOut() {
      run += 1;
      await (await loadMock()).signOut();
      apply(null);
    },
    /** A 401 survived the token refresh: the session is over. */
    expire() {
      run += 1;
      if (!hostManaged()) void loadMock().then((m) => m.signOut());
      apply(null);
    },
  };
}
