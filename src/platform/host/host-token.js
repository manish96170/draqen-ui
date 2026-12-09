// Host token provider wrapper (F26 9.2.8): memoises the token until near expiry and shares one in-flight call.
import { DraqenError, isDraqenError } from '../api/errors.js';

/** @typedef {{ token: string, expiresAt?: number | null }} TokenGrant */
/** @typedef {(opts: { forceRefresh: boolean }) => Promise<string | TokenGrant | null | undefined>} TokenProvider */
/** @typedef {{ token: string, expiresAt: number | null }} Cached */

/** @param {string | TokenGrant | null | undefined} grant @returns {Cached | null} */
function readGrant(grant) {
  const token = typeof grant === 'string' ? grant : grant?.token;
  if (!token) return null;
  return {
    token,
    expiresAt: typeof grant === 'object' && grant ? (grant.expiresAt ?? null) : null,
  };
}

/** A provider that throws or rejects is an authentication failure; the original error is the `cause`. */
/** @param {unknown} error @returns {DraqenError} */
const authFailure = (error) =>
  isDraqenError(error)
    ? error
    : new DraqenError({
        code: 'unauthenticated',
        status: 401,
        message: 'the host could not provide a token',
        cause: error,
      });

/**
 * @param {TokenProvider | null | undefined} provider supplied by the host; absent means unauthenticated
 * @param {{ now?: () => number, skewMs?: number }} [opts] `skewMs`: refresh this long before expiry
 * @returns {{ getToken(opts?: { forceRefresh?: boolean }): Promise<string | null> }}
 */
export function createTokenProvider(provider, { now = Date.now, skewMs = 30_000 } = {}) {
  /** @type {Cached | null} */
  let cached = null;
  /** @type {{ promise: Promise<string | null>, forced: boolean } | null} */
  let inflight = null;
  let seq = 0;

  const fresh = () => cached && (cached.expiresAt === null || cached.expiresAt - skewMs > now());

  /** @param {boolean} forceRefresh @param {number} mine only the newest load may write the cache */
  async function load(forceRefresh, mine) {
    try {
      const grant = readGrant(await /** @type {TokenProvider} */ (provider)({ forceRefresh }));
      if (mine === seq) cached = grant;
      return grant?.token ?? null;
    } catch (error) {
      if (mine === seq) cached = null;
      throw authFailure(error);
    }
  }

  /** @param {boolean} forced */
  function start(forced) {
    const entry = { forced, promise: load(forced, ++seq) };
    inflight = entry;
    const clear = () => void (inflight === entry && (inflight = null));
    entry.promise.then(clear, clear);
    return entry.promise;
  }

  return {
    async getToken({ forceRefresh = false } = {}) {
      if (!provider) return null;
      if (!forceRefresh && fresh()) return /** @type {Cached} */ (cached).token;
      // A refresh may share a load in flight only when that load is itself forced (concurrent 401s collapse
      // into one provider call). A plain load that began before the 401 may carry the rejected token.
      if (inflight && (inflight.forced || !forceRefresh)) return inflight.promise;
      if (forceRefresh) cached = null;
      return start(forceRefresh);
    },
  };
}
