import { bpOf } from './useBreakpoint.js';

/** Container width, fractional (a rounded clientWidth would misplace 639.5). @param {HTMLElement} el */
const widthOf = (el) => el.getBoundingClientRect?.().width || el.clientWidth;

/**
 * Publishes the breakpoint of the app root (`.dq-root`) as `data-bp`. A ResizeObserver follows the container; where
 * it is missing, window resize and visibility changes re-measure the container instead. An IntersectionObserver
 * (when present) re-measures once a root that mounted hidden (width 0) becomes visible. The first value is read
 * synchronously so the first render already matches the container queries.
 * @param {HTMLElement} rootEl
 * @param {{ RO?: typeof ResizeObserver, IO?: typeof IntersectionObserver, win?: Window }} [env]
 */
export function createBreakpointStore(rootEl, env = {}) {
  const RO = 'RO' in env ? env.RO : globalThis.ResizeObserver;
  const IO = 'IO' in env ? env.IO : globalThis.IntersectionObserver;
  const win = env.win ?? globalThis.window;
  let bp = bpOf(widthOf(rootEl)) ?? 'desktop';
  const subs = new Set();
  const apply = (/** @type {number} */ width) => {
    const next = bpOf(width);
    if (!next || next === bp) return;
    bp = next;
    rootEl.setAttribute('data-bp', bp);
    subs.forEach((fn) => fn());
  };
  const measure = () => apply(widthOf(rootEl));
  return {
    get: () => bp,
    measure,
    subscribe: (/** @type {() => void} */ fn) => (subs.add(fn), () => void subs.delete(fn)),
    /** @returns {() => void} stop */
    start() {
      rootEl.setAttribute('data-bp', bp);
      /** @type {(() => void)[]} */
      const stops = [];
      if (RO) {
        const ro = new RO((entries) => {
          const e = entries[entries.length - 1];
          apply(e.contentRect?.width ?? widthOf(rootEl));
        });
        ro.observe(rootEl);
        stops.push(() => ro.disconnect());
      } else if (win) {
        for (const type of ['resize', 'orientationchange']) {
          win.addEventListener(type, measure);
          stops.push(() => win.removeEventListener(type, measure));
        }
      }
      if (win?.document) {
        win.document.addEventListener('visibilitychange', measure);
        stops.push(() => win.document.removeEventListener('visibilitychange', measure));
      }
      if (IO) {
        const io = new IO(measure);
        io.observe(rootEl);
        stops.push(() => io.disconnect());
      }
      return () => stops.forEach((fn) => fn());
    },
  };
}
