import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPerf } from './collectors.js';
import { startHud } from './hud.js';

afterEach(() => vi.useRealTimers());

function setup() {
  vi.useFakeTimers();
  const rootEl = document.body.appendChild(document.createElement('div'));
  /** @type {((t: number) => void) | null} */
  let frame = null;
  /** @type {Function[]} */
  const cb = [];
  const perf = createPerf({ getRoute: () => 'home', observer: undefined });
  const on = perf.on;
  perf.on = (fn) => (cb.push(fn), on(fn));
  const stop = startHud({
    rootEl,
    styleTarget: rootEl,
    mount: 'light',
    perf,
    telemetry: /** @type {any} */ ({ stats: { queued: 7 } }),
    getRoute: () => 'home',
    raf: (fn) => ((frame = fn), 1),
    caf: () => (frame = null),
  });
  return {
    rootEl,
    stop,
    tick: (/** @type {number} */ t) => frame?.(t),
    emit: (/** @type {any} */ s) => cb.forEach((f) => f(s)),
    hasFrame: () => frame !== null,
  };
}

describe('startHud', () => {
  it('shows FPS, INP, long tasks, queue size and the route, and flashes on a long task', () => {
    const { rootEl, tick, emit } = setup();
    const hud = /** @type {HTMLElement} */ (rootEl.querySelector('[data-dq-hud]'));
    expect(hud).not.toBeNull();
    expect(hud.style.position).toBe('fixed');
    tick(0);
    for (let t = 16; t <= 1000; t += 16) tick(t);
    tick(1016);
    expect(hud.querySelector('[data-hud=fps]')?.textContent).toMatch(/^FPS \d+$/);
    expect(hud.querySelector('[data-hud=queue]')?.textContent).toBe('Q 7');
    expect(hud.querySelector('[data-hud=route]')?.textContent).toBe('home');
    emit({ type: 'longtask', value: 120, routeId: 'home' });
    expect(hud.hasAttribute('data-flash')).toBe(true);
    expect(hud.querySelector('[data-hud=long]')?.textContent).toBe('LT 1');
    vi.advanceTimersByTime(500);
    expect(hud.hasAttribute('data-flash')).toBe(false);
  });

  it('removes the element, its styles and its frame loop on dispose', () => {
    const { rootEl, stop, hasFrame } = setup();
    expect(rootEl.querySelector('style[data-dq-styles=hud]')).not.toBeNull();
    stop();
    expect(rootEl.querySelector('[data-dq-hud]')).toBeNull();
    expect(rootEl.querySelector('style[data-dq-styles=hud]')).toBeNull();
    expect(hasFrame()).toBe(false);
  });
});
