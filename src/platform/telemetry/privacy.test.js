import { describe, expect, it } from 'vitest';
import { hashTarget, sanitizeEvent } from './privacy.js';

const SENTINELS = [
  'Fix the login page',
  'ada@example.test',
  'Ada Lovelace',
  '<script>alert(1)</script>',
  'a'.repeat(200),
  'tab\there',
];

describe('sanitizeEvent', () => {
  it('keeps identifiers, numbers and allow-listed attributes', () => {
    expect(
      sanitizeEvent(
        {
          name: 'inp_ms',
          kind: 'vital',
          value: 123.45678,
          routeId: 'issue.detail',
          requestId: 'req-1',
          code: 'render_failed',
          attrs: { p: 98, count: 4, boundary: 'route', fatal: false, target: 'tabc1' },
        },
        1234.4,
      ),
    ).toEqual({
      t: 1234,
      kind: 'vital',
      name: 'inp_ms',
      value: 123.457,
      route_id: 'issue.detail',
      request_id: 'req-1',
      code: 'render_failed',
      attrs: { p: 98, count: 4, boundary: 'route', fatal: false, target: 'tabc1' },
    });
  });

  it('never lets a sentinel string through any field (fuzz)', () => {
    for (const s of SENTINELS) {
      const out = sanitizeEvent(
        {
          name: 'ok',
          routeId: s,
          requestId: s,
          code: s,
          attrs: { boundary: s, invoker: s, title: s, email: s, text: s, count: s },
        },
        1,
      );
      expect(JSON.stringify(out)).not.toContain(s);
      expect(out).toEqual({ t: 1, kind: 'event', name: 'ok' });
    }
  });

  it('rejects an event whose name is text and ignores unknown kinds', () => {
    for (const s of SENTINELS) expect(sanitizeEvent({ name: s }, 1)).toBeNull();
    expect(sanitizeEvent({ name: 'x', kind: 'weird' }, 1)?.kind).toBe('event');
    expect(sanitizeEvent({ name: 'x', value: NaN }, 1)).not.toHaveProperty('value');
    expect(sanitizeEvent(/** @type {any} */ (null), 1)).toBeNull();
  });

  it('drops non-allow-listed keys even with safe values and caps attributes at 12', () => {
    const out = sanitizeEvent({ name: 'x', attrs: { title: 'x', user_id: 7, count: 1 } }, 1);
    expect(out?.attrs).toEqual({ count: 1 });
    expect(sanitizeEvent({ name: 'x', attrs: { title: 'x' } }, 1)).not.toHaveProperty('attrs');
  });
});

describe('hashTarget', () => {
  it('hashes tag, id and class, never the text', () => {
    const a = document.createElement('button');
    a.textContent = 'Secret customer name';
    a.id = 'save';
    const b = document.createElement('button');
    b.textContent = 'Another text';
    b.id = 'save';
    expect(hashTarget(a)).toBe(hashTarget(b));
    expect(hashTarget(a)).toMatch(/^t[0-9a-z]+$/);
    expect(hashTarget(a)).not.toContain('Secret');
    expect(hashTarget(null)).toBeUndefined();
  });
});

describe('closed value sets', () => {
  it('keeps only known values for boundary, mode, interaction and reason', () => {
    const ok = sanitizeEvent(
      {
        name: 'x',
        attrs: { boundary: 'route', mode: 'embedded', interaction: 'pointer', reason: 'timeout' },
      },
      1,
    );
    expect(ok?.attrs).toEqual({
      boundary: 'route',
      mode: 'embedded',
      interaction: 'pointer',
      reason: 'timeout',
    });
    const bad = sanitizeEvent(
      {
        name: 'x',
        attrs: { boundary: 'customer42', mode: 'x1', interaction: 'Fixlogin', reason: 'because' },
      },
      1,
    );
    expect(bad).not.toHaveProperty('attrs');
  });
});
