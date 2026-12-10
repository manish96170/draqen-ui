// Web-vitals collectors (F26 9.14): INP, long tasks, long animation frames, layout shift and LCP, read with
// PerformanceObserver. Nothing is observed until `createPerf` runs and an unsupported entry type is skipped.
// Entries carry no text: a DOM target is reported as a hash of its tag, id and class names only.
import { observeAll } from './observers.js';
import { createRouteStats, quantile, reportRoutes, reportSession, snapshot } from './stats.js';

export { quantile };

/**
 * @typedef {{ type: 'inp' | 'longtask' | 'loaf' | 'cls' | 'lcp', value: number, routeId: string }} Sample
 * @param {{ getRoute: () => string | null | undefined, observer?: typeof PerformanceObserver | undefined }} o
 */
export function createPerf({ getRoute, observer = globalThis.PerformanceObserver }) {
  const stats = createRouteStats();
  const routeOf = () => getRoute() ?? 'none';
  /** @type {Set<(s: Sample) => void>} */
  const listeners = new Set();
  const session = {
    cls: 0,
    clsDirty: false,
    lcp: -1,
    lcpSent: false,
    win: { value: 0, start: 0, last: 0 },
  };
  const emit = (/** @type {string} */ type, /** @type {number} */ value) => {
    const s = /** @type {Sample} */ ({ type, value, routeId: routeOf() });
    for (const fn of listeners) fn(s);
  };
  const observers = observeAll(observer, { of: stats.of, routeOf, session, emit });

  return {
    /** @param {(s: Sample) => void} fn @returns {() => void} */
    on(fn) {
      listeners.add(fn);
      return () => void listeners.delete(fn);
    },
    /** Live numbers for the HUD and for Playwright (`window.__draqenPerf`). */
    snapshot: () => snapshot(stats, session),
    /**
     * Telemetry events for what changed since the last call: p98 INP per route that saw new interactions, long
     * task and LoAF counts per route (deltas), the layout shift when it grew and LCP once.
     * @returns {import('@/platform/telemetry/privacy.js').RawEvent[]}
     */
    report: () => [...reportRoutes(stats), ...reportSession(session, routeOf())],
    dispose() {
      for (const o of observers) o.disconnect();
      listeners.clear();
    },
  };
}

/** @typedef {ReturnType<typeof createPerf>} Perf */
