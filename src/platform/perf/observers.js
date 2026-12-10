// The PerformanceObserver entry handlers behind the collectors. Each takes the batch of entries and the
// shared context `c`: `of(route)` stats, `routeOf()`, `emit(type, value)` and the session-wide `session`.
import { hashTarget } from '@/platform/telemetry/privacy.js';
import { MAX_INTERACTIONS } from './stats.js';

const GAP_MS = 1000;
const WINDOW_MS = 5000;

/** @typedef {{ of: (id: string) => import('./stats.js').RouteStats, routeOf: () => string, emit: (type: string, value: number) => void,
 *   session: { cls: number, clsDirty: boolean, lcp: number, lcpSent: boolean, win: { value: number, start: number, last: number } } }} Ctx */

/** Interactions: the worst duration per `interactionId`. @param {any[]} entries @param {Ctx} c */
export function onEvents(entries, c) {
  for (const e of entries) {
    if (!e.interactionId) continue;
    const r = c.of(c.routeOf());
    const known = r.inp.has(e.interactionId);
    if (e.duration <= (r.inp.get(e.interactionId) ?? 0)) continue;
    if (!known && r.inp.size >= MAX_INTERACTIONS) continue;
    r.inp.set(e.interactionId, e.duration);
    r.inpDirty = true;
    if (e.duration > r.worst.duration)
      r.worst = { duration: e.duration, target: hashTarget(e.target) };
    c.emit('inp', e.duration);
  }
}

/** @param {any[]} entries @param {Ctx} c */
export function onLongTasks(entries, c) {
  for (const e of entries) {
    const r = c.of(c.routeOf());
    if (e.duration > 50) r.long50 += 1;
    if (e.duration > 100) r.long100 += 1;
    c.emit('longtask', e.duration);
  }
}

/** Long animation frames: the worst one per route, with the invoker type of its first script (no URLs). @param {any[]} entries @param {Ctx} c */
export function onFrames(entries, c) {
  for (const e of entries) {
    const r = c.of(c.routeOf());
    r.loafCount += 1;
    if (e.duration > r.loafMax) {
      r.loafMax = e.duration;
      r.loafInvoker = e.scripts?.[0]?.invokerType;
    }
    c.emit('loaf', e.duration);
  }
}

/** CLS is the worst session window (gap < 1 s, length < 5 s) of shifts without recent input. @param {any[]} entries @param {Ctx} c */
export function onShifts(entries, c) {
  const s = c.session;
  for (const e of entries) {
    if (e.hadRecentInput) continue;
    const fits = e.startTime - s.win.last < GAP_MS && e.startTime - s.win.start < WINDOW_MS;
    s.win = fits
      ? { ...s.win, value: s.win.value + e.value, last: e.startTime }
      : { value: e.value, start: e.startTime, last: e.startTime };
    if (s.win.value <= s.cls) continue;
    s.cls = s.win.value;
    s.clsDirty = true;
    c.emit('cls', s.cls);
  }
}

/** @param {any[]} entries @param {Ctx} c */
export function onPaint(entries, c) {
  const last = entries.at(-1);
  if (!last) return;
  if (!c.session.lcpSent) c.session.lcp = last.startTime;
  c.emit('lcp', last.startTime);
}

/** @param {typeof PerformanceObserver | undefined} observer @param {string} type @param {(entries: any[]) => void} fn @param {object} [extra] @returns {PerformanceObserver | null} */
function watch(observer, type, fn, extra) {
  if (!observer?.supportedEntryTypes?.includes(type)) return null;
  try {
    const o = new observer((list) => fn(list.getEntries()));
    o.observe({ type, buffered: true, ...extra });
    return o;
  } catch {
    return null; // an observer that refuses its options is skipped
  }
}

/** Starts every collector the browser supports. @param {typeof PerformanceObserver | undefined} observer @param {Ctx} c @returns {PerformanceObserver[]} */
export function observeAll(observer, c) {
  /** @type {[string, (e: any[], c: Ctx) => void, object?][]} */
  const plan = [
    ['event', onEvents, { durationThreshold: 40 }],
    ['longtask', onLongTasks],
    ['long-animation-frame', onFrames],
    ['layout-shift', onShifts],
    ['largest-contentful-paint', onPaint],
  ];
  return plan.flatMap(([type, fn, extra]) => watch(observer, type, (e) => fn(e, c), extra) ?? []);
}
