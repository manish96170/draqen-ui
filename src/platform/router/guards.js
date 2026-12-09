// Route guards (F26 RULE-43), evaluated in this order: (1) session, (2) membership, (3) route allow-list
// and member type, (4) required atom, (5) entitlement. Only (1) and (2) are auth errors for the host.
// Unknown, not-allowed and staff-only routes all answer "notfound" so nothing leaks (RULE-44).

/** @typedef {{ authenticated?: boolean, member?: boolean, allowedRoutes?: ReadonlySet<string> | null,
 *   memberType?: string | null, can?: (atom: string) => boolean, entitled?: (key: string) => boolean }} GuardContext */
/** @typedef {'ok' | 'notfound' | 'forbidden' | 'unauthenticated' | 'no_workspace'} Status */
/** @typedef {{ status: Status }} Decision */
/** @typedef {import('../features/defineFeature.js').RouteDef} RouteDef */

/** @type {((route: RouteDef, ctx: GuardContext) => Status | false)[]} */
const CHECKS = [
  (_r, c) => c.authenticated === false && 'unauthenticated',
  (_r, c) => c.member === false && 'no_workspace',
  (r, c) => !!c.allowedRoutes && !c.allowedRoutes.has(r.id) && 'notfound',
  (r, c) =>
    !!r.guard?.memberTypes && !r.guard.memberTypes.includes(c.memberType ?? '') && 'notfound',
  (r, c) => !!r.guard?.atom && !!c.can && !c.can(r.guard.atom) && 'forbidden',
  (r, c) =>
    !!r.guard?.entitlement && !!c.entitled && !c.entitled(r.guard.entitlement) && 'forbidden',
];

/** @param {RouteDef | null | undefined} route @param {GuardContext} [ctx] @returns {Decision} */
export function evaluateGuard(route, ctx = {}) {
  if (!route) return { status: 'notfound' };
  for (const check of CHECKS) {
    const status = check(route, ctx);
    if (status) return { status };
  }
  return { status: 'ok' };
}

/** @param {Status} status @returns {{ code: 'unauthenticated' | 'no_workspace', status: number, retryable: boolean } | null} */
export function authErrorOf(status) {
  if (status === 'unauthenticated')
    return { code: 'unauthenticated', status: 401, retryable: true };
  if (status === 'no_workspace') return { code: 'no_workspace', status: 403, retryable: false };
  return null;
}
