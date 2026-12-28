// RTK Query base (F26 9.3). One `api` for non-synced endpoints; features add endpoints with
// `api.injectEndpoints` in their own lazy `api.js`. The http client reaches the base query through the
// store's thunk `extra` argument, so the module-level `api` is shared by every per-element store.
import { createApi } from '@reduxjs/toolkit/query';
import { isDraqenError } from './errors.js';

/** The contract's server URL is `/v1`: generated endpoints are relative to it, hand-written ones may already carry it. @param {string} url */
export const withApiBase = (url) =>
  /^\/v1(\/|\?|$)/.test(url) ? url : `/v1${url.startsWith('/') ? '' : '/'}${url}`;

/** @typedef {{ url: string, method?: string, body?: unknown, params?: Record<string, unknown>,
 *   headers?: Record<string, string | undefined> }} QueryArgs */

/** @type {import('@reduxjs/toolkit/query').BaseQueryFn<string | QueryArgs, unknown,
 *   { code: string, status: number, message: string, requestId: string | null,
 *   fields: Record<string, string> | null }>} */
export const draqenBaseQuery = async (args, { extra, signal }) => {
  const http = /** @type {{ http: import('./http.js').Http }} */ (extra).http;
  const a = typeof args === 'string' ? { url: args } : args;
  const url = withApiBase(a.url);
  // generated endpoints pass optional headers (Idempotency-Key) as possibly undefined
  const headers = a.headers
    ? Object.fromEntries(Object.entries(a.headers).filter(([, v]) => v !== undefined))
    : undefined;
  try {
    const data = await http.request(url, {
      method: a.method,
      body: a.body,
      query: a.params,
      headers: /** @type {Record<string, string> | undefined} */ (headers),
      signal,
    });
    return { data: data ?? null };
  } catch (e) {
    if (isDraqenError(e)) {
      const { code, status, message, requestId, fields } = e;
      return { error: { code, status, message, requestId, fields } };
    }
    throw e;
  }
};

export const api = createApi({
  reducerPath: 'api',
  baseQuery: draqenBaseQuery,
  keepUnusedDataFor: 60,
  tagTypes: ['Job', 'Config', 'Admin'],
  endpoints: () => ({}),
});
