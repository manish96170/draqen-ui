import { describe, expect, it, vi } from 'vitest';
import { createFetchTransport, createHttp } from './http.js';
import { DraqenError } from './errors.js';

const ok = (/** @type {any} */ body = { ok: true }, headers = {}) => ({
  status: 200,
  headers,
  body,
});
const problem = (/** @type {number} */ status, /** @type {any} */ body = {}) => ({
  status,
  headers: { 'content-type': 'application/problem+json' },
  body,
});
const make = (/** @type {any[]} */ replies, extra = {}) => {
  const queue = [...replies];
  const transport = vi.fn(async () => {
    const r = queue.shift();
    if (r instanceof Error) throw r;
    return r;
  });
  const http = createHttp({ transport, baseUrl: 'https://api.test/', retryDelayMs: 0, ...extra });
  return { http, transport };
};
const sent = (/** @type {any} */ t, n = 0) => t.mock.calls[n][0];

describe('http request building', () => {
  it('builds the url, query and json body, with a request id and bearer token', async () => {
    const { http, transport } = make([ok()], {
      getToken: async () => 'tok',
      getWorkspace: () => 'acme',
      newRequestId: () => 'rid-1',
    });
    await http.post('/v1/issues', { a: 1 }, { query: { q: 'x y', skip: undefined } });
    expect(sent(transport)).toMatchObject({
      url: 'https://api.test/v1/issues?q=x+y',
      method: 'POST',
      body: '{"a":1}',
      headers: {
        authorization: 'Bearer tok',
        'x-request-id': 'rid-1',
        'x-workspace': 'acme',
        'content-type': 'application/json',
      },
    });
  });

  it('sends no authorization header without a token', async () => {
    const { http, transport } = make([ok()]);
    await http.get('/v1/me');
    expect(sent(transport).headers.authorization).toBeUndefined();
  });
});

describe('http errors', () => {
  it('maps problem+json to DraqenError with code, status, request id and fields', async () => {
    const { http } = make([
      problem(422, { code: 'validation_failed', detail: 'bad', fields: { title: 'required' } }),
    ]);
    const err = await http.post('/x', {}).catch((e) => e);
    expect(err).toBeInstanceOf(DraqenError);
    expect(err).toMatchObject({
      code: 'validation_failed',
      status: 422,
      message: 'bad',
      fields: { title: 'required' },
    });
    expect(err.requestId).toBeTruthy();
  });

  it('prefers the server request id and falls back to a status code', async () => {
    const { http } = make([{ status: 404, headers: { 'x-request-id': 'srv-9' }, body: 'nope' }]);
    await expect(http.get('/x')).rejects.toMatchObject({
      code: 'not_found',
      requestId: 'srv-9',
    });
  });
});

describe('http token refresh and auth errors', () => {
  it('refreshes the token once on 401 and retries the request', async () => {
    const getToken = vi.fn(async ({ forceRefresh } = {}) => (forceRefresh ? 'new' : 'old'));
    const { http, transport } = make([problem(401), ok({ done: 1 })], { getToken });
    expect(await http.get('/x')).toEqual({ done: 1 });
    expect(sent(transport, 0).headers.authorization).toBe('Bearer old');
    expect(sent(transport, 1).headers.authorization).toBe('Bearer new');
  });

  it('reports one auth error when the refreshed request is still 401', async () => {
    const onAuthError = vi.fn();
    const { http, transport } = make([problem(401), problem(401)], {
      getToken: async () => 't',
      onAuthError,
    });
    await expect(http.get('/x')).rejects.toMatchObject({ code: 'unauthenticated', status: 401 });
    expect(transport).toHaveBeenCalledTimes(2);
    expect(onAuthError).toHaveBeenCalledTimes(1);
  });
});

describe('http retries', () => {
  it('retries GET on 5xx and on network errors', async () => {
    const { http, transport } = make([problem(503), new Error('down'), ok({ n: 1 })]);
    expect(await http.get('/x')).toEqual({ n: 1 });
    expect(transport).toHaveBeenCalledTimes(3);
  });

  it('gives up after the retries and reports the last failure', async () => {
    const { http } = make([new Error('a'), new Error('b'), new Error('c')]);
    await expect(http.get('/x')).rejects.toMatchObject({ code: 'network_error', status: 0 });
  });

  it('never retries a write', async () => {
    const { http, transport } = make([problem(503), ok()]);
    await expect(http.post('/x', {})).rejects.toMatchObject({ code: 'server_error' });
    expect(transport).toHaveBeenCalledTimes(1);
  });
});

describe('default fetch transport', () => {
  it('parses json, lower-cases headers and maps 204 to null', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response('{"a":1}', { status: 200, headers: { 'Content-Type': 'application/json' } }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const t = createFetchTransport(/** @type {any} */ (fetchImpl));
    const req = { url: 'u', method: 'GET', headers: {} };
    expect(await t(req)).toMatchObject({ status: 200, body: { a: 1 } });
    expect((await t(req)).body).toBeNull();
  });
});
