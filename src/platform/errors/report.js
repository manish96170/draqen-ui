// The `draqen:error` detail for a caught render error. Same shape the router and boot already emit.
import { classifyError } from './classify.js';

/** @typedef {'app' | 'route' | 'panel'} BoundaryLevel */
/** @typedef {{ code: string, fatal: boolean, boundary: BoundaryLevel, routeId: string | null,
 *   status: number | null, requestId: string | null, message: string }} ErrorDetail */

/** @param {unknown} error @param {{ boundary: BoundaryLevel, fatal: boolean, routeId?: string | null }} o @returns {ErrorDetail} */
export function errorDetail(error, { boundary, fatal, routeId = null }) {
  const { code, status, requestId } = classifyError(error);
  return {
    code,
    fatal,
    boundary,
    routeId,
    status,
    requestId,
    message: error instanceof Error ? error.message : String(error),
  };
}

/** The text "Copy details" puts on the clipboard: identifiers only. @param {ErrorDetail} d */
export const diagnosticsText = (d) =>
  JSON.stringify(
    {
      code: d.code,
      boundary: d.boundary,
      routeId: d.routeId,
      status: d.status,
      requestId: d.requestId,
      time: new Date().toISOString(),
    },
    null,
    2,
  );
