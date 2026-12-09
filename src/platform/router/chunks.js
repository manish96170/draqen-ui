// Page chunk cache for the router: one load per route, one retry after a short delay, and a failure is
// forgotten so the next navigation tries again.

/** @param {number} [retryDelay] ms between the first failure and the retry
 * @returns {(route: import('../features/defineFeature.js').RouteDef) => Promise<Function>} */
export function createChunkLoader(retryDelay = 250) {
  /** @type {Map<string, Promise<Function>>} */
  const cache = new Map();
  return (route) => {
    let p = cache.get(route.id);
    if (!p) {
      const attempt = () =>
        Promise.resolve(route.chunk()).then((m) => /** @type {any} */ (m).default);
      p = attempt()
        .catch(() => new Promise((r) => setTimeout(r, retryDelay)).then(attempt))
        .catch((error) => {
          cache.delete(route.id);
          throw error;
        });
      cache.set(route.id, p);
    }
    return p;
  };
}
