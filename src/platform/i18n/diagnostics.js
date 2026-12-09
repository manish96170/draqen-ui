// Missing-key and error reporting: dev warns once per key, production only feeds the telemetry hook.

/** @typedef {{ type: 'missing'|'fallback', key: string, locale: string }} MissingEvent */
/** @typedef {{ type: 'load'|'parse'|'format'|'listener', key?: string, lang?: string, ns?: string,
 *   error: unknown }} ErrorEvent */

/**
 * @param {{ dev: boolean, warn: (msg: string) => void, onMissing?: (e: MissingEvent) => void,
 *   onError?: (e: ErrorEvent) => void }} o
 */
export function createReporter({ dev, warn, onMissing, onError }) {
  const seen = new Set(/** @type {string[]} */ ([]));
  /** @param {string} id @returns {boolean} true the first time */
  const first = (id) => !seen.has(id) && Boolean(seen.add(id));
  return {
    /** @param {MissingEvent} e */
    missing(e) {
      if (!first(`${e.type}\u0000${e.locale}\u0000${e.key}`)) return;
      if (e.type === 'missing' && dev)
        warn(`[i18n] missing key "${e.key}" for locale "${e.locale}"`);
      onMissing?.(e);
    },
    /** @param {ErrorEvent} e */
    error(e) {
      if (
        e.type === 'load' ||
        first(`${e.type}\u0000${e.key}\u0000${String(e.error).slice(0, 80)}`)
      )
        onError?.(e);
    },
  };
}
