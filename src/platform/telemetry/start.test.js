// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PRINT_QUEUE, createClient, errorEvent, parseSample } from './start.js';
import { sanitizeEvent } from './privacy.js';

describe('parseSample', () => {
  it('is off without the attribute, default when empty, clamped when numeric', () => {
    expect(parseSample(null)).toBeNull();
    expect(parseSample('')).toBe(10);
    expect(parseSample('25')).toBe(25);
    expect(parseSample('0')).toBe(0);
    expect(parseSample('900')).toBe(100);
    expect(parseSample('-5')).toBe(0);
    expect(parseSample('yes')).toBe(10);
  });
});

describe('errorEvent', () => {
  it('carries identifiers and never the message', () => {
    const detail = {
      code: 'render_failed',
      fatal: false,
      boundary: 'route',
      routeId: 'example.crash',
      status: 500,
      requestId: 'req-9',
      message: 'Cannot read title of "Fix login for ada@example.test"',
    };
    const wire = sanitizeEvent(errorEvent(detail, 'home'), 1);
    expect(wire).toEqual({
      t: 1,
      kind: 'error',
      name: 'ui_error',
      code: 'render_failed',
      route_id: 'example.crash',
      request_id: 'req-9',
      attrs: { boundary: 'route', fatal: false, status: 500 },
    });
    expect(JSON.stringify(wire)).not.toContain('ada@');
  });

  it('falls back to the current route and survives a detail without fields', () => {
    expect(sanitizeEvent(errorEvent({ code: 'outside_base_path' }, 'home'), 1)).toMatchObject({
      route_id: 'home',
      code: 'outside_base_path',
    });
    expect(sanitizeEvent(errorEvent(undefined, null), 1)).toMatchObject({ name: 'ui_error' });
  });
});

describe('createClient', () => {
  afterEach(() => vi.unstubAllGlobals());
  const services = (/** @type {string} */ status) =>
    /** @type {any} */ ({
      store: { getState: () => ({ session: { status } }) },
      auth: { getToken: async () => 'tok' },
    });

  it('debug only: prints batches with console.debug, sends nothing and keeps a short queue', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
    const t = createClient(
      /** @type {any} */ ({ mode: 'embedded', debug: true, telemetry: null }),
      services('booting'),
      () => {},
    );
    for (let i = 0; i < 80; i++) t.event({ name: 'e', value: i });
    expect(t.stats.queued).toBe(PRINT_QUEUE);
    await t.flush();
    expect(debug).toHaveBeenCalledTimes(1);
    expect(debug.mock.calls[0][0]).toBe('[draqen telemetry]');
    expect(debug.mock.calls[0][1]).toMatchObject({ events: expect.any(Array) });
    expect(fetchSpy).not.toHaveBeenCalled();
    t.dispose();
  });

  it('opted in: waits for a ready session, then posts with keepalive', async () => {
    const fetchSpy = vi.fn(async () => new Response(null, { status: 202 }));
    vi.stubGlobal('fetch', fetchSpy);
    let status = 'booting';
    const s = /** @type {any} */ ({
      store: { getState: () => ({ session: { status } }) },
      auth: { getToken: async () => 'tok' },
    });
    const t = createClient(
      /** @type {any} */ ({ mode: 'embedded', debug: false, telemetry: '100' }),
      s,
      () => {},
    );
    t.event({ name: 'e' });
    await t.flush();
    expect(fetchSpy).not.toHaveBeenCalled();
    status = 'ready';
    await t.flush();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = /** @type {any} */ (fetchSpy.mock.calls[0]);
    expect(url).toBe('/v1/telemetry/ui');
    expect(init.keepalive).toBe(true);
    t.dispose();
  });
});
