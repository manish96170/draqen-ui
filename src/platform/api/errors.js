// Errors of the http layer (F26 RULE-33): `application/problem+json` becomes a DraqenError.

/** @typedef {{ code: string, status: number, requestId?: string | null, fields?: Record<string, string> | null,
 *   message?: string, cause?: unknown }} DraqenErrorInit */

export class DraqenError extends Error {
  /** @param {DraqenErrorInit} init */
  constructor({ code, status, requestId = null, fields = null, message, cause }) {
    super(message ?? code, cause === undefined ? undefined : { cause });
    this.name = 'DraqenError';
    this.code = code;
    this.status = status;
    this.requestId = requestId;
    this.fields = fields;
  }
}

/** Codes for failures that never reached the server or returned no problem document. */
const STATUS_CODES = /** @type {Record<number, string>} */ ({
  400: 'validation_failed',
  401: 'unauthenticated',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
  429: 'rate_limited',
});

/** @param {unknown} v @returns {v is Record<string, any>} */
const isObj = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * @param {number} status @param {unknown} body parsed response body @param {string | null} requestId
 * @returns {DraqenError}
 */
export function fromProblem(status, body, requestId) {
  const p = isObj(body) ? body : {};
  const code =
    (typeof p.code === 'string' && p.code) ||
    STATUS_CODES[status] ||
    (status >= 500 ? 'server_error' : 'request_failed');
  const message =
    typeof p.detail === 'string' ? p.detail : typeof p.title === 'string' ? p.title : undefined;
  const fields = isObj(p.fields) ? p.fields : null;
  return new DraqenError({ code, status, requestId, fields, message });
}

/** @param {unknown} cause @returns {DraqenError} a status-0 error for network failures */
export function networkError(cause) {
  return new DraqenError({
    code: 'network_error',
    status: 0,
    message: cause instanceof Error ? cause.message : 'network error',
    cause,
  });
}

/** @param {unknown} e @returns {e is DraqenError} */
export const isDraqenError = (e) => e instanceof DraqenError;
