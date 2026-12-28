// Target lookup by [data-tour-id] inside the active root (shadow root or element), never `document`.

/** @param {string} id */
const selector = (id) => `[data-tour-id="${id.replace(/["\\]/g, '\\$&')}"]`;

/** @param {ParentNode} root @param {string} id @returns {HTMLElement | null} */
export const findTarget = (root, id) => root.querySelector(selector(id));

/**
 * Resolves with the target as soon as it exists, or null after `timeout` ms or when `signal` aborts.
 * @param {ParentNode} root @param {string} id @param {{ timeout?: number, signal?: AbortSignal }} [o]
 * @returns {Promise<HTMLElement | null>}
 */
export function waitForTarget(root, id, { timeout = 4000, signal } = {}) {
  const now = findTarget(root, id);
  if (now) return Promise.resolve(now);
  return new Promise((resolve) => {
    /** @param {HTMLElement | null} v */
    const done = (v) => {
      mo.disconnect();
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      resolve(v);
    };
    const onAbort = () => done(null);
    const mo = new MutationObserver(() => {
      const el = findTarget(root, id);
      if (el) done(el);
    });
    const timer = setTimeout(() => done(null), timeout);
    signal?.addEventListener('abort', onAbort);
    mo.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-tour-id'],
    });
  });
}

/**
 * Calls `fn` once on the first `event` on the target (observes only; never prevents or changes anything).
 * @param {HTMLElement} el @param {string} event @param {() => void} fn @returns {() => void} stop
 */
export function advanceOnce(el, event, fn) {
  el.addEventListener(event, fn, { once: true, capture: true });
  return () => el.removeEventListener(event, fn, { capture: true });
}
