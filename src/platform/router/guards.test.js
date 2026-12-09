import { describe, expect, it } from 'vitest';
import { authErrorOf, evaluateGuard } from './guards.js';

const route = (/** @type {object} */ guard = {}) =>
  /** @type {any} */ ({ id: 'issues.team', path: '/x', chunk: () => null, guard });

describe('evaluateGuard (RULE-43 order)', () => {
  it('unknown route is notfound', () => {
    expect(evaluateGuard(null).status).toBe('notfound');
  });

  it('(1) session first, (2) membership second', () => {
    const ctx = { authenticated: false, member: false, can: () => false };
    expect(evaluateGuard(route({ atom: 'a' }), ctx).status).toBe('unauthenticated');
    expect(evaluateGuard(route(), { member: false }).status).toBe('no_workspace');
  });

  it('(3) allow-list and member types answer notfound, never forbidden', () => {
    expect(evaluateGuard(route(), { allowedRoutes: new Set(['other']) }).status).toBe('notfound');
    expect(evaluateGuard(route(), { allowedRoutes: new Set(['issues.team']) }).status).toBe('ok');
    const staff = route({ memberTypes: ['internal'] });
    expect(evaluateGuard(staff, { memberType: 'customer' }).status).toBe('notfound');
    expect(evaluateGuard(staff, { memberType: 'internal' }).status).toBe('ok');
    expect(evaluateGuard(staff, {}).status).toBe('notfound');
  });

  it('(4) atom then (5) entitlement answer forbidden', () => {
    const r = route({ atom: 'issue.read', entitlement: 'roadmap' });
    expect(evaluateGuard(r, { can: () => false, entitled: () => true }).status).toBe('forbidden');
    expect(evaluateGuard(r, { can: () => true, entitled: () => false }).status).toBe('forbidden');
    expect(evaluateGuard(r, { can: (a) => a === 'issue.read', entitled: () => true }).status).toBe(
      'ok',
    );
  });

  it('is permissive without hints (the engine is not wired yet)', () => {
    expect(evaluateGuard(route({ atom: 'a', entitlement: 'b' })).status).toBe('ok');
  });
});

describe('authErrorOf', () => {
  it('only session and membership are auth errors', () => {
    expect(authErrorOf('unauthenticated')).toMatchObject({ code: 'unauthenticated', status: 401 });
    expect(authErrorOf('no_workspace')).toMatchObject({ code: 'no_workspace', status: 403 });
    expect(authErrorOf('forbidden')).toBeNull();
    expect(authErrorOf('notfound')).toBeNull();
    expect(authErrorOf('ok')).toBeNull();
  });
});
