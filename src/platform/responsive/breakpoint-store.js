import { bpOf } from './useBreakpoint.js';

/**
 * One ResizeObserver on the app root (`.dq-root`) publishing `data-bp` on it. The first value is read
 * synchronously so the first render already matches the container queries.
 * @param {HTMLElement} rootEl
 * @param {typeof ResizeObserver | undefined} [RO]
 */
export function createBreakpointStore(rootEl, RO = globalThis.ResizeObserver) {
  let bp = bpOf(rootEl.clientWidth) ?? 'desktop';
  const subs = new Set();
  /** @param {number} width */
  const apply = (width) => {
    const next = bpOf(width);
    if (!next || next === bp) return;
    bp = next;
    rootEl.setAttribute('data-bp', bp);
    subs.forEach((fn) => fn());
  };
  return {
    get: () => bp,
    subscribe: (/** @type {() => void} */ fn) => (subs.add(fn), () => void subs.delete(fn)),
    /** @returns {() => void} stop */
    start() {
      rootEl.setAttribute('data-bp', bp);
      if (!RO) return () => {};
      const ro = new RO((entries) => {
        const e = entries[entries.length - 1];
        apply(e.contentBoxSize?.[0]?.inlineSize ?? e.contentRect.width);
      });
      ro.observe(rootEl);
      return () => ro.disconnect();
    },
  };
}
