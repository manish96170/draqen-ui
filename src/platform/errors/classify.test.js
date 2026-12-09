import { describe, expect, it } from 'vitest';
import { DraqenError } from '@/platform/api/errors.js';
import { classifyError, isChunkError } from './classify.js';
import { diagnosticsText, errorDetail } from './report.js';

describe('classifyError', () => {
  it('reads DraqenError status, code and request id', () => {
    const e = new DraqenError({ code: 'internal', status: 503, requestId: 'req-1' });
    expect(classifyError(e)).toEqual({
      kind: 'server',
      code: 'internal',
      status: 503,
      requestId: 'req-1',
      retryable: true,
    });
  });

  it.each([
    [0, 'network', true],
    [401, 'unauthenticated', false],
    [403, 'forbidden', false],
    [404, 'not_found', false],
    [429, 'rate_limited', true],
    [409, 'unknown', true],
  ])('status %i is %s (retryable %s)', (status, kind, retryable) => {
    const info = classifyError(new DraqenError({ code: 'x', status }));
    expect(info).toMatchObject({ kind, retryable });
  });

  it('detects chunk load failures and offers no retry', () => {
    const e = new TypeError('Failed to fetch dynamically imported module: /a.js');
    expect(isChunkError(e)).toBe(true);
    expect(classifyError(e)).toMatchObject({
      kind: 'chunk',
      code: 'chunk_load_failed',
      retryable: false,
    });
    const named = Object.assign(new Error('x'), { name: 'ChunkLoadError' });
    expect(isChunkError(named)).toBe(true);
  });

  it('treats anything else, including non-errors, as a render failure', () => {
    expect(classifyError(new Error('boom'))).toMatchObject({
      kind: 'unknown',
      code: 'render_failed',
    });
    expect(classifyError(undefined)).toMatchObject({ kind: 'unknown', retryable: true });
  });
});

describe('errorDetail', () => {
  it('builds the draqen:error detail', () => {
    const e = new DraqenError({ code: 'forbidden', status: 403, requestId: 'r9', message: 'no' });
    expect(errorDetail(e, { boundary: 'route', fatal: false, routeId: 'issues' })).toEqual({
      code: 'forbidden',
      fatal: false,
      boundary: 'route',
      routeId: 'issues',
      status: 403,
      requestId: 'r9',
      message: 'no',
    });
  });

  it('diagnostics carry identifiers only, never the message', () => {
    const d = errorDetail(new Error('secret title'), { boundary: 'app', fatal: true });
    const text = diagnosticsText(d);
    expect(text).not.toContain('secret title');
    expect(JSON.parse(text)).toMatchObject({ code: 'render_failed', boundary: 'app' });
  });
});
