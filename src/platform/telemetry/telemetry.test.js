import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTelemetry } from './telemetry.js';

afterEach(() => vi.useRealTimers());

/** @param {object} [o] */
function setup(o = {}) {
  vi.useFakeTimers();
  /** @type {any[]} */
  const batches = [];
  const page = new EventTarget();
  const t = createTelemetry({
    send: async (b) => void batches.push(b),
    sessionId: 'session-1',
    appVersion: 'dev',
    mode: 'embedded',
    samplePercent: 100,
    page: /** @type {any} */ (page),
    ...o,
  });
  return { t, batches, page };
}

describe('createTelemetry', () => {
  it('sends a contract-shaped batch every 30 s and not before', async () => {
    const { t, batches } = setup();
    t.track('opened', { route_id: 'home', count: 2, title: 'Fix login' });
    await vi.advanceTimersByTimeAsync(29_000);
    expect(batches).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(batches).toHaveLength(1);
    expect(batches[0]).toMatchObject({
      session_id: 'session-1',
      app_version: 'dev',
      mode: 'embedded',
    });
    expect(batches[0].events).toEqual([
      expect.objectContaining({
        kind: 'event',
        name: 'opened',
        route_id: 'home',
        attrs: { count: 2 },
      }),
    ]);
    expect(JSON.stringify(batches)).not.toContain('Fix login');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(batches).toHaveLength(1);
  });

  it('flushes at 100 events, and splits by count and by bytes', async () => {
    const { t, batches } = setup();
    for (let i = 0; i < 100; i++) t.event({ name: 'e' });
    await vi.advanceTimersByTimeAsync(0);
    expect(batches.map((b) => b.events.length)).toEqual([100]);
    const small = setup({ maxBytes: 400, maxEvents: 100 });
    for (let i = 0; i < 12; i++) small.t.event({ name: 'e', attrs: { count: i } });
    await small.t.flush();
    expect(small.batches.length).toBeGreaterThan(1);
    for (const b of small.batches) expect(JSON.stringify(b).length).toBeLessThanOrEqual(400);
    expect(small.batches.flatMap((b) => b.events)).toHaveLength(12);
  });

  it('keeps every real batch under the server limits (100 events, 64 KB)', async () => {
    const { t, batches } = setup({ maxQueue: 5000 });
    for (let i = 0; i < 1000; i++)
      t.event({
        name: 'e'.repeat(60),
        routeId: 'r'.repeat(60),
        requestId: 'q'.repeat(60),
        code: 'c'.repeat(60),
      });
    await t.flush();
    expect(batches.flatMap((b) => b.events)).toHaveLength(1000);
    for (const b of batches) {
      expect(b.events.length).toBeLessThanOrEqual(100);
      expect(JSON.stringify(b).length).toBeLessThan(64 * 1024);
    }
  });

  it('flushes when the page is hidden or unloads', async () => {
    const { t, batches, page } = setup();
    t.event({ name: 'a' });
    page.dispatchEvent(new Event('pagehide'));
    await vi.advanceTimersByTimeAsync(0);
    expect(batches).toHaveLength(1);
    t.event({ name: 'b' });
    await t.flush();
    expect(batches).toHaveLength(2);
  });

  it('flushes on visibilitychange only when the tab is hidden', async () => {
    const doc = Object.assign(new EventTarget(), { visibilityState: 'visible' });
    const { t, batches } = setup({ page: Object.assign(new EventTarget(), { document: doc }) });
    t.event({ name: 'a' });
    doc.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(0);
    expect(batches).toHaveLength(0);
    doc.visibilityState = 'hidden';
    doc.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(0);
    expect(batches).toHaveLength(1);
  });

  it('samples once per session: a session outside the sample sends nothing', async () => {
    const out = setup({ samplePercent: 10, random: () => 0.5 });
    expect(out.t.sampled).toBe(false);
    expect(out.t.event({ name: 'a' })).toBe(false);
    await out.t.flush();
    expect(out.batches).toHaveLength(0);
    const inn = setup({ samplePercent: 10, random: () => 0.05 });
    expect(inn.t.sampled).toBe(true);
    expect(inn.t.event({ name: 'a' })).toBe(true);
  });

  it('holds events until the session can send, bounds the queue and drops failed batches', async () => {
    let ready = false;
    const { t, batches } = setup({ canSend: () => ready, maxQueue: 5 });
    for (let i = 0; i < 9; i++) t.event({ name: 'e', value: i });
    await t.flush();
    expect(batches).toHaveLength(0);
    expect(t.stats).toMatchObject({ queued: 5, dropped: 4 });
    ready = true;
    await t.flush();
    expect(batches[0].events.map((/** @type {any} */ e) => e.value)).toEqual([4, 5, 6, 7, 8]);

    const failing = setup({ send: () => Promise.reject(new Error('down')) });
    failing.t.event({ name: 'a' });
    await failing.t.flush();
    expect(failing.t.stats).toMatchObject({ queued: 0, dropped: 1, sent: 0 });
  });

  it('drops an invalid event, collects before each flush and stops after dispose', async () => {
    const collect = vi.fn();
    const { t, batches } = setup({ collect });
    expect(t.event({ name: 'not a token' })).toBe(false);
    t.event({ name: 'a' });
    t.dispose();
    await vi.advanceTimersByTimeAsync(0);
    expect(collect).toHaveBeenCalled();
    expect(batches).toHaveLength(1);
    expect(t.event({ name: 'b' })).toBe(false);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(batches).toHaveLength(1);
  });

  it('mark and measure use dq: names and record a timing event', async () => {
    const entries = new Map();
    const perf = {
      mark: vi.fn((n) => entries.set(n, 1)),
      measure: vi.fn((n, a, b) => {
        if (!entries.has(a)) throw new Error('missing mark');
        return /** @type {any} */ ({ duration: 12.5, name: n, b });
      }),
    };
    const { t, batches } = setup({ perf });
    t.mark('boot-start');
    t.measure('boot', 'boot-start');
    t.measure('nope', 'missing');
    expect(perf.mark).toHaveBeenCalledWith('dq:boot-start');
    await t.flush();
    expect(batches[0].events).toEqual([
      expect.objectContaining({ kind: 'timing', name: 'boot', value: 12.5 }),
    ]);
  });
});
