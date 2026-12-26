// Keep the store synchronous while loading the request implementation only on first use.
import { networkError } from './errors.js';
/** @param {Promise<import('./http.js').Http>} pending @param {AbortSignal | undefined} signal */
function waitForClient(pending, signal) {
  if (!signal) return pending;
  if (signal.aborted) return Promise.reject(signal.reason);
  return new Promise((resolve, reject) => {
    const abort = () => {
      signal.removeEventListener('abort', abort);
      reject(signal.reason);
    };
    signal.addEventListener('abort', abort, { once: true });
    pending.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

/**
 * @param {Parameters<typeof import('./http.js').createHttp>[0]} [options]
 * @param {() => Promise<typeof import('./http.js')>} [load]
 * @returns {import('./http.js').Http}
 */
export function createLazyHttp(options, load = () => import('./http.js')) {
  /** @type {Promise<import('./http.js').Http> | undefined} */
  let client;
  /** @param {string} path @param {import('./http.js').RequestOptions} [opts] */
  async function request(path, opts = {}) {
    opts.signal?.throwIfAborted();
    client ??= load()
      .then((m) => m.createHttp(options))
      .catch((error) => {
        const failure = networkError(error);
        failure.code = 'chunk_load_failed';
        throw failure;
      });
    const http = await waitForClient(client, opts.signal);
    return http.request(path, opts);
  }
  return {
    request,
    get: (path, o) => request(path, { ...o, method: 'GET' }),
    post: (path, body, o) => request(path, { ...o, method: 'POST', body }),
    put: (path, body, o) => request(path, { ...o, method: 'PUT', body }),
    patch: (path, body, o) => request(path, { ...o, method: 'PATCH', body }),
    delete: (path, o) => request(path, { ...o, method: 'DELETE' }),
  };
}
