// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { errorEvent, parseSample } from './start.js';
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
