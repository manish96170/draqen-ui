// Per-route accumulators of the vitals collectors and the events they turn into when reported.

/** @param {number[]} sorted ascending @param {number} q 0..1 */
export const quantile = (sorted, q) =>
  sorted.length
    ? sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(q * sorted.length) - 1))]
    : 0;

export const MAX_INTERACTIONS = 500;

const fresh = () => ({
  inp: /** @type {Map<number, number>} */ (new Map()),
  worst: { duration: 0, target: /** @type {string | undefined} */ (undefined) },
  inpDirty: false,
  long50: 0,
  long100: 0,
  loafCount: 0,
  loafMax: 0,
  loafInvoker: /** @type {string | undefined} */ (undefined),
});

/** @typedef {ReturnType<typeof fresh>} RouteStats @typedef {import('@/platform/telemetry/privacy.js').RawEvent} RawEvent */

export function createRouteStats() {
  /** @type {Map<string, RouteStats>} */
  const routes = new Map();
  return {
    routes,
    /** @param {string} id */
    of(id) {
      let r = routes.get(id);
      if (!r) routes.set(id, (r = fresh()));
      return r;
    },
    /** Every interaction duration of the session, ascending. */
    interactions: () =>
      [...routes.values()].flatMap((r) => [...r.inp.values()]).sort((a, b) => a - b),
    /** @param {'long50' | 'long100'} k */
    total: (k) => [...routes.values()].reduce((n, r) => n + r[k], 0),
  };
}

/** @param {string} routeId @param {RouteStats} r @returns {RawEvent[]} */
function inpEvents(routeId, r) {
  if (!r.inpDirty) return [];
  r.inpDirty = false;
  const sorted = [...r.inp.values()].sort((a, b) => a - b);
  return [
    {
      name: 'inp_ms',
      kind: 'vital',
      value: quantile(sorted, 0.98),
      routeId,
      attrs: { p: 98, count: sorted.length, target: r.worst.target },
    },
  ];
}

/** @param {string} routeId @param {RouteStats} r @returns {RawEvent[]} */
function taskEvents(routeId, r) {
  /** @type {RawEvent[]} */
  const out = [];
  if (r.long50) {
    const attrs = { count_50: r.long50, count_100: r.long100 };
    out.push({ name: 'long_tasks', kind: 'vital', value: r.long50, routeId, attrs });
    r.long50 = r.long100 = 0;
  }
  if (r.loafCount) {
    const attrs = { count: r.loafCount, invoker: r.loafInvoker };
    out.push({ name: 'loaf_ms', kind: 'vital', value: r.loafMax, routeId, attrs });
    r.loafCount = r.loafMax = 0;
    r.loafInvoker = undefined;
  }
  return out;
}

/** Events for what changed since the last call (deltas are reset). @param {ReturnType<typeof createRouteStats>} stats @returns {RawEvent[]} */
export const reportRoutes = (stats) =>
  [...stats.routes].flatMap(([id, r]) => [...inpEvents(id, r), ...taskEvents(id, r)]);

/** Session-wide shift and paint events, once each: CLS when it grew, LCP the first time. @param {{ cls: number, clsDirty: boolean, lcp: number, lcpSent: boolean }} s @param {string} routeId @returns {RawEvent[]} */
export function reportSession(s, routeId) {
  /** @type {RawEvent[]} */
  const out = [];
  if (s.clsDirty) out.push({ name: 'cls', kind: 'vital', value: s.cls, routeId });
  if (s.lcp >= 0 && !s.lcpSent) out.push({ name: 'lcp_ms', kind: 'vital', value: s.lcp, routeId });
  s.clsDirty = false;
  s.lcpSent = s.lcp >= 0;
  return out;
}

/** Live numbers for the HUD and for Playwright. @param {ReturnType<typeof createRouteStats>} stats @param {{ cls: number, lcp: number }} s */
export function snapshot(stats, s) {
  const all = stats.interactions();
  const measures = globalThis.performance?.getEntriesByType('measure') ?? [];
  return {
    inp: quantile(all, 0.98),
    interactions: all.length,
    cls: s.cls,
    lcp: s.lcp,
    long50: stats.total('long50'),
    long100: stats.total('long100'),
    measures: measures
      .filter((m) => m.name.startsWith('dq:'))
      .map((m) => ({ name: m.name, duration: m.duration })),
  };
}
