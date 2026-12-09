// Host token provider wrapper (F26 9.2.8): memoises the token until near expiry and shares one in-flight call.

/** @typedef {{ token: string, expiresAt?: number | null }} TokenGrant */
/** @typedef {(opts: { forceRefresh: boolean }) => Promise<string | TokenGrant | null | undefined>} TokenProvider */

/**
 * @param {TokenProvider | null | undefined} provider supplied by the host; absent means unauthenticated
 * @param {{ now?: () => number, skewMs?: number }} [opts] `skewMs`: refresh this long before expiry
 * @returns {{ getToken(opts?: { forceRefresh?: boolean }): Promise<string | null> }}
 */
export function createTokenProvider(provider, { now = Date.now, skewMs = 30_000 } = {}) {
  /** @type {{ token: string, expiresAt: number | null } | null} */
  let cached = null;
  /** @type {Promise<string | null> | null} */
  let inflight = null;

  const fresh = () => cached && (cached.expiresAt === null || cached.expiresAt - skewMs > now());

  /** @param {boolean} forceRefresh */
  const load = (forceRefresh) => {
    inflight ??= (async () => {
      try {
        const grant = await /** @type {TokenProvider} */ (provider)({ forceRefresh });
        const token = typeof grant === 'string' ? grant : grant?.token;
        const expiresAt = typeof grant === 'object' && grant ? (grant.expiresAt ?? null) : null;
        cached = token ? { token, expiresAt } : null;
        return cached?.token ?? null;
      } finally {
        inflight = null;
      }
    })();
    return inflight;
  };

  return {
    async getToken({ forceRefresh = false } = {}) {
      if (!provider) return null;
      if (!forceRefresh && fresh()) return /** @type {NonNullable<typeof cached>} */ (cached).token;
      if (forceRefresh) cached = null;
      return load(forceRefresh);
    },
  };
}
