// HTTP layer (F26-U03). The transport is injected: the default one wraps `fetch`, tests pass a mock.
// Adds the bearer token and `X-Request-Id`, refreshes the token once on 401, retries GET on network
// errors and 5xx, and maps problem+json to DraqenError. Features reach the API only through this module.
import { DraqenError, fromProblem, isDraqenError, networkError } from './errors.js';

/** @typedef {{ url: string, method: string, headers: Record<string, string>, body?: string,
 *   signal?: AbortSignal, keepalive?: boolean }} TransportRequest */
/** @typedef {{ status: number, headers: Record<string, string>, body: unknown }} TransportResponse
 * `headers` keys are lower case; `body` is the parsed JSON, or the text when it is not JSON. */
/** @typedef {(req: TransportRequest) => Promise<TransportResponse>} Transport */
/** @typedef {{ method?: string, query?: Record<string, unknown>, body?: unknown,
 *   headers?: Record<string, string>, signal?: AbortSignal, silent?: boolean,
 *   keepalive?: boolean }} RequestOptions `keepalive` lets the request outlive the page (body <= 64 KB). */

/** @param {typeof fetch} [fetchImpl] @returns {Transport} */
export function createFetchTransport(fetchImpl) {
  return async ({ url, method, headers, body, signal, keepalive }) => {
    const res = await (fetchImpl ?? globalThis.fetch)(url, {
      method,
      headers,
      body,
      signal,
      ...(keepalive && { keepalive }),
    });
    /** @type {Record<string, string>} */
    const out = {};
    res.headers.forEach((v, k) => (out[k.toLowerCase()] = v));
    const text = res.status === 204 ? '' : await res.text();
    /** @type {unknown} */
    let parsed = text;
    if (text && /json/i.test(out['content-type'] ?? '')) {
      try {
        parsed = JSON.parse(text);
      } catch {
        /* keep the text */
      }
    }
    return { status: res.status, headers: out, body: text === '' ? null : parsed };
  };
}

const newRequestId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/** @param {string} base @param {string} path @param {Record<string, unknown> | undefined} query */
function buildUrl(base, path, query) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) if (v != null) qs.append(k, String(v));
  const s = qs.toString();
  return `${base.replace(/\/+$/, '')}${path.startsWith('/') ? path : `/${path}`}${s ? `?${s}` : ''}`;
}

/** @param {AbortSignal} signal */
const abortReason = (signal) => signal.reason ?? new DOMException('aborted', 'AbortError');

/** Settles with `promise`, or rejects as soon as `signal` aborts. @template T @param {Promise<T>} promise @param {AbortSignal | undefined} signal @returns {Promise<T>} */
function raceAbort(promise, signal) {
  if (!signal) return promise;
  if (signal.aborted) {
    promise.catch(() => {});
    return Promise.reject(abortReason(signal));
  }
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(abortReason(signal));
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
  });
}

/** @param {number} ms @param {AbortSignal} [signal] */
const sleep = (ms, signal) => raceAbort(new Promise((r) => setTimeout(r, ms)), signal);

/** A failing token provider is an authentication failure. @param {unknown} e @returns {DraqenError} */
const asAuthError = (e) =>
  isDraqenError(e)
    ? e
    : new DraqenError({
        code: 'unauthenticated',
        status: 401,
        message: 'could not obtain a token',
        cause: e,
      });

/** @param {string} base @param {string} path @param {RequestOptions} opts @param {Record<string, string>} extra */
function buildRequest(base, path, opts, extra) {
  const method = (opts.method ?? 'GET').toUpperCase();
  /** @type {Record<string, string>} */
  const headers = { accept: 'application/json', ...opts.headers, ...extra };
  const hasBody = opts.body !== undefined;
  if (hasBody) headers['content-type'] = 'application/json';
  return {
    url: buildUrl(base, path, opts.query),
    method,
    headers,
    body: hasBody ? JSON.stringify(opts.body) : undefined,
    signal: opts.signal,
    ...(opts.keepalive && { keepalive: true }),
  };
}

/**
 * One transport call; a thrown transport error becomes a status-0 DraqenError.
 * @param {Transport} transport @param {TransportRequest} req @param {string} requestId
 * @returns {Promise<{ res: TransportResponse | null, failure: DraqenError | null }>}
 */
async function call(transport, req, requestId) {
  try {
    return { res: await transport(req), failure: null };
  } catch (e) {
    if (req.signal?.aborted) throw e;
    const failure = networkError(e);
    failure.requestId = requestId;
    return { res: null, failure };
  }
}

/**
 * The bearer token for one attempt. A failing provider is an authentication failure (reported once).
 * @param {{ getToken?: (opts?: { forceRefresh?: boolean }) => Promise<string | null>,
 *   onAuthError?: (e: DraqenError) => void }} auth @param {boolean} forceRefresh @param {AbortSignal} [signal]
 */
async function fetchToken({ getToken, onAuthError }, forceRefresh, signal) {
  if (!getToken) return null;
  try {
    return await raceAbort(Promise.resolve(getToken({ forceRefresh })), signal);
  } catch (e) {
    if (signal?.aborted) throw e;
    const error = asAuthError(e);
    onAuthError?.(error);
    throw error;
  }
}

/**
 * One request with its retries; the sleep between tries ends when the signal aborts.
 * @param {Transport} transport @param {TransportRequest} req
 * @param {{ requestId: string, maxRetries: number, retryDelayMs: number }} o
 * @returns {Promise<TransportResponse>}
 */
async function send(transport, req, { requestId, maxRetries, retryDelayMs }) {
  for (let n = 0; ; n++) {
    const { res, failure } = await call(transport, req, requestId);
    if ((res && res.status < 500) || n >= maxRetries) {
      if (failure) throw failure;
      return /** @type {TransportResponse} */ (res);
    }
    await sleep(retryDelayMs * 2 ** n, req.signal);
  }
}

/**
 * @param {{ transport?: Transport, baseUrl?: string,
 *   getToken?: (opts?: { forceRefresh?: boolean }) => Promise<string | null>,
 *   getWorkspace?: () => string | null | undefined,
 *   onAuthError?: (e: DraqenError) => void, retries?: number, retryDelayMs?: number,
 *   newRequestId?: () => string }} [options]
 */
export function createHttp(options = {}) {
  const {
    transport = createFetchTransport(),
    baseUrl = '',
    getToken,
    getWorkspace,
    onAuthError,
    retries = 2,
    retryDelayMs = 200,
    newRequestId: makeId = newRequestId,
  } = options;

  /** @param {string} path @param {RequestOptions} opts @param {boolean} forceRefresh */
  async function attempt(path, opts, forceRefresh) {
    const requestId = makeId();
    opts.signal?.throwIfAborted();
    const token = await fetchToken({ getToken, onAuthError }, forceRefresh, opts.signal);
    const workspace = getWorkspace?.();
    const req = buildRequest(baseUrl, path, opts, {
      'x-request-id': requestId,
      ...(token && { authorization: `Bearer ${token}` }),
      ...(workspace && { 'x-workspace': workspace }),
    });
    const maxRetries = req.method === 'GET' ? retries : 0;
    const res = await send(transport, req, { requestId, maxRetries, retryDelayMs });
    return { res, requestId };
  }

  /**
   * @param {string} path @param {RequestOptions} [opts]
   * @returns {Promise<any>} the parsed body; rejects with DraqenError
   */
  async function request(path, opts = {}) {
    let out = await attempt(path, opts, false);
    if (out.res.status === 401 && getToken) out = await attempt(path, opts, true);
    return settle(out.res, out.requestId, onAuthError);
  }

  return withVerbs(request);
}

/** @param {TransportResponse} res @param {string} requestId @param {((e: DraqenError) => void) | undefined} onAuthError */
function settle(res, requestId, onAuthError) {
  if (res.status >= 200 && res.status < 300) return res.body;
  const error = fromProblem(res.status, res.body, res.headers['x-request-id'] ?? requestId);
  if (res.status === 401) onAuthError?.(error);
  throw error;
}

/** @param {(path: string, opts?: RequestOptions) => Promise<any>} request */
function withVerbs(request) {
  return {
    request,
    /** @param {string} path @param {RequestOptions} [o] */
    get: (path, o) => request(path, { ...o, method: 'GET' }),
    /** @param {string} path @param {unknown} [body] @param {RequestOptions} [o] */
    post: (path, body, o) => request(path, { ...o, method: 'POST', body }),
    /** @param {string} path @param {unknown} [body] @param {RequestOptions} [o] */
    put: (path, body, o) => request(path, { ...o, method: 'PUT', body }),
    /** @param {string} path @param {unknown} [body] @param {RequestOptions} [o] */
    patch: (path, body, o) => request(path, { ...o, method: 'PATCH', body }),
    /** @param {string} path @param {RequestOptions} [o] */
    delete: (path, o) => request(path, { ...o, method: 'DELETE' }),
  };
}

/** @typedef {ReturnType<typeof createHttp>} Http */
