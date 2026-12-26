// Turns whatever was thrown into a small description the boundaries can render and report. Only codes,
// statuses and request ids leave this module: never messages or stacks (F26 RULE-48).
import { isDraqenError } from '@/platform/api/errors.js';

/** @typedef {'chunk' | 'network' | 'unauthenticated' | 'forbidden' | 'not_found' | 'rate_limited' | 'server' | 'unknown'} ErrorKind */
/** @typedef {{ kind: ErrorKind, code: string, status: number | null, requestId: string | null, retryable: boolean }} ErrorInfo */

const CHUNK_RE =
  /dynamically imported module|importing a module script failed|loading (css )?chunk|failed to fetch dynamically/i;

/** @param {unknown} e */
export const isChunkError = (e) =>
  e instanceof Error && (e.name === 'ChunkLoadError' || CHUNK_RE.test(e.message));

/** @param {number} status @returns {ErrorKind} */
function kindOfStatus(status) {
  if (status === 0) return 'network';
  if (status === 401) return 'unauthenticated';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not_found';
  if (status === 429) return 'rate_limited';
  return status >= 500 ? 'server' : 'unknown';
}

/** A chunk that failed once stays failed (React.lazy caches the rejection): only a reload helps. @param {unknown} error @returns {ErrorInfo} */
export function classifyError(error) {
  if (error && typeof error === 'object' && 'code' in error && error.code === 'chunk_load_failed')
    return {
      kind: 'chunk',
      code: 'chunk_load_failed',
      status: 0,
      requestId: null,
      retryable: false,
    };
  if (isDraqenError(error)) {
    const kind = kindOfStatus(error.status);
    const retryable = kind !== 'unauthenticated' && kind !== 'forbidden' && kind !== 'not_found';
    return { kind, code: error.code, status: error.status, requestId: error.requestId, retryable };
  }
  if (isChunkError(error)) {
    return {
      kind: 'chunk',
      code: 'chunk_load_failed',
      status: null,
      requestId: null,
      retryable: false,
    };
  }
  return { kind: 'unknown', code: 'render_failed', status: null, requestId: null, retryable: true };
}
