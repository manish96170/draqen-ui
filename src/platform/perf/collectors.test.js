import { describe, expect, it, vi } from 'vitest';
import { createPerf, quantile } from './collectors.js';

/** A PerformanceObserver double: `emit(type, entries)` delivers entries to the observers of that type. */
function fakeObserver(
  supported = [
    'event',
    'longtask',
    'long-animation-frame',
    'layout-shift',
    'largest-contentful-paint',
  ],
) {
  /** @type {{ type: string, cb: Function, opts: any, disconnected: boolean }[]} */
  const all = [];
  class Observer {
    static supportedEntryTypes = supported;
    /** @param {Function} cb */
    constructor(cb) {
      this.rec = { type: '', cb, opts: null, disconnected: false };
      all.push(this.rec);
    }
    observe(/** @type {any} */ opts) {
      this.rec.type = opts.type;
      this.rec.opts = opts;
    }
    disconnect() {
      this.rec.disconnected = true;
    }
  }
  return {
    Observer: /** @type {any} */ (Observer),
    all,
    emit: (/** @type {string} */ type, /** @type {any[]} */ entries) =>
      all.filter((o) => o.type === type).forEach((o) => o.cb({ getEntries: () => entries })),
  };
}

const setup = (/** @type {string[] | undefined} */ supported = undefined) => {
  const fake = fakeObserver(supported);
  let route = 'home';
  const perf = createPerf({ getRoute: () => route, observer: fake.Observer });
  return { fake, perf, go: (/** @type {string} */ r) => (route = r) };
};

describe('quantile', () => {
  it('is the nearest-rank value', () => {
    expect(quantile([], 0.98)).toBe(0);
    expect(quantile([10], 0.98)).toBe(10);
    const hundred = Array.from({ length: 100 }, (_, i) => i + 1);
    expect(quantile(hundred, 0.98)).toBe(98);
    expect(quantile(hundred, 0.5)).toBe(50);
  });
});

describe('createPerf', () => {
  it('observes only what the browser supports, buffered, with the 40 ms event threshold', () => {
    const { fake } = setup(['event', 'layout-shift']);
    expect(fake.all.map((o) => o.type).sort()).toEqual(['event', 'layout-shift']);
    expect(fake.all.find((o) => o.type === 'event')?.opts).toMatchObject({
      buffered: true,
      durationThreshold: 40,
    });
    expect(() => createPerf({ getRoute: () => null, observer: undefined })).not.toThrow();
  });

  it('INP: worst duration per interaction, p98 per route, target hashed, reported once until new data', () => {
    const { fake, perf, go } = setup();
    const target = document.createElement('button');
    target.textContent = 'Delete customer Ada Lovelace';
    fake.emit('event', [
      { interactionId: 0, duration: 900, target },
      { interactionId: 1, duration: 60, target },
      { interactionId: 1, duration: 180, target },
      { interactionId: 1, duration: 100, target },
      { interactionId: 2, duration: 80, target },
    ]);
    go('issues');
    fake.emit('event', [{ interactionId: 3, duration: 50, target }]);
    const out = perf.report();
    const home = out.find((e) => e.name === 'inp_ms' && e.routeId === 'home');
    expect(home).toMatchObject({ kind: 'vital', value: 180, attrs: { p: 98, count: 2 } });
    expect(out.find((e) => e.routeId === 'issues')?.value).toBe(50);
    expect(JSON.stringify(out)).not.toContain('Delete customer');
    expect(perf.report()).toEqual([]);
    expect(perf.snapshot()).toMatchObject({ inp: 180, interactions: 3 });
  });

  it('long tasks are counted over 50 and 100 ms per route and LoAF reports its worst frame', () => {
    const { fake, perf } = setup();
    fake.emit('longtask', [{ duration: 60 }, { duration: 120 }, { duration: 200 }]);
    fake.emit('long-animation-frame', [
      {
        duration: 90,
        scripts: [{ invokerType: 'event-listener', sourceURL: 'https://x.test/secret.js' }],
      },
      { duration: 70, scripts: [] },
    ]);
    const out = perf.report();
    expect(out.find((e) => e.name === 'long_tasks')).toMatchObject({
      value: 3,
      routeId: 'home',
      attrs: { count_50: 3, count_100: 2 },
    });
    expect(out.find((e) => e.name === 'loaf_ms')).toMatchObject({
      value: 90,
      attrs: { count: 2, invoker: 'event-listener' },
    });
    expect(JSON.stringify(out)).not.toContain('secret.js');
    expect(perf.report()).toEqual([]);
  });

  it('CLS ignores shifts after input and keeps the worst session window; LCP is reported once', () => {
    const { fake, perf } = setup();
    fake.emit('layout-shift', [
      { startTime: 100, value: 0.05 },
      { startTime: 500, value: 0.05 },
      { startTime: 600, value: 0.5, hadRecentInput: true },
      { startTime: 9000, value: 0.04 },
    ]);
    fake.emit('largest-contentful-paint', [{ startTime: 800 }, { startTime: 1200 }]);
    const first = perf.report();
    expect(first.find((e) => e.name === 'cls')?.value).toBeCloseTo(0.1);
    expect(first.find((e) => e.name === 'lcp_ms')?.value).toBe(1200);
    fake.emit('largest-contentful-paint', [{ startTime: 3000 }]);
    expect(perf.report().find((e) => e.name === 'lcp_ms')).toBeUndefined();
  });

  it('notifies listeners and disconnects everything on dispose', () => {
    const { fake, perf } = setup();
    const seen = vi.fn();
    const off = perf.on(seen);
    fake.emit('longtask', [{ duration: 80 }]);
    expect(seen).toHaveBeenCalledWith({ type: 'longtask', value: 80, routeId: 'home' });
    off();
    fake.emit('longtask', [{ duration: 80 }]);
    expect(seen).toHaveBeenCalledTimes(1);
    perf.dispose();
    expect(fake.all.every((o) => o.disconnected)).toBe(true);
  });
});
