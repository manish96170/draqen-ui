// Route table of the mock API: problem+json errors, a mock session, a few entity endpoints and the control
// API (`/__mock/*`) with a latency and a failure knob. Pure: a request goes in, a response comes out.
import { createState, issueToken } from './state.mjs';

/** @typedef {import('./state.mjs').MockState} MockState */
/** @typedef {{ method: string, path: string, query: URLSearchParams, headers: Record<string, string | undefined>,
 *   body: any }} MockRequest */
/** @typedef {{ status: number, body: unknown, headers?: Record<string, string> }} MockResponse */

const TITLES = /** @type {Record<number, string>} */ ({
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  503: 'Service Unavailable',
});

/** @param {number} status @param {string} code @param {string} [detail] @param {Record<string, unknown>} [extra] @returns {MockResponse} */
export const problem = (status, code, detail, extra = {}) => ({
  status,
  headers: { 'content-type': 'application/problem+json' },
  body: {
    type: `https://draqen.dev/problems/${code}`,
    title: TITLES[status] ?? 'Error',
    status,
    code,
    ...(detail && { detail }),
    ...extra,
  },
});

/** @param {unknown} body @param {number} [status] @returns {MockResponse} */
const json = (body, status = 200) => ({ status, body });

/** @param {MockState} s @param {MockRequest} req */
const authorized = (s, req) => {
  const m = /^Bearer (.+)$/i.exec(req.headers.authorization ?? '');
  return Boolean(m && s.tokens.has(m[1]));
};

const SESSION = {
  user: { id: 'user-1', email: 'ada@example.test', name: 'Ada Lovelace' },
  workspace: { id: 'ws-1', slug: 'acme', name: 'Acme' },
  memberType: 'member',
  permissions: ['issue.read', 'issue.write'],
  entitlements: [],
};

/** @param {MockState} s @param {MockRequest} req */
function createIssue(s, req) {
  if (!req.body?.title)
    return problem(400, 'validation_failed', 'title is required', {
      fields: { title: 'required' },
    });
  const issue = {
    id: `DQ-${s.issues.length + 1}`,
    title: String(req.body.title),
    status: 'open',
    teamId: req.body.teamId ?? 'team-1',
    version: 1,
  };
  s.issues.push(issue);
  return json(issue, 201);
}

/** @param {MockState} s @param {MockRequest} req */
function issuesRoute(s, req) {
  const id = req.path.split('/')[3];
  if (!id && req.method === 'GET') {
    const limit = Number(req.query.get('limit') ?? 50);
    return json({ items: s.issues.slice(0, limit), total: s.issues.length });
  }
  if (!id && req.method === 'POST') return createIssue(s, req);
  const found = s.issues.find((i) => i.id === id);
  if (!found) return problem(404, 'not_found', `issue ${id} does not exist`);
  if (req.method === 'GET') return json(found);
  if (req.method !== 'PATCH') return problem(404, 'not_found');
  if (req.body?.expected_version !== found.version)
    return problem(409, 'version_conflict', 'the issue changed', { current: found });
  Object.assign(found, req.body, {
    id: found.id,
    expected_version: undefined,
    version: found.version + 1,
  });
  return json(found);
}

const UNAUTH = () => problem(401, 'unauthenticated');

/** @type {Record<string, (s: MockState, req: MockRequest) => MockResponse>} */
const API = {
  'GET /ping': () => json({ ok: true }),
  'POST /auth/session': (s) => {
    s.counters.sessions += 1;
    return json({ access_token: issueToken(s), expires_in: 900, ...SESSION });
  },
  'POST /auth/refresh': (s) => {
    s.counters.refreshes += 1;
    return json({ access_token: issueToken(s), expires_in: 900 });
  },
  'GET /me': (s, req) => (authorized(s, req) ? json(SESSION) : UNAUTH()),
  'GET /me/navigation': (s, req) =>
    authorized(s, req)
      ? json({ items: [{ id: 'example.nav', route: '/_example', group: 'dev' }] })
      : UNAUTH(),
  'GET /teams': (s, req) => (authorized(s, req) ? json({ items: s.teams }) : UNAUTH()),
};

/**
 * The `/v1` API. Counts the request, applies the failure knob, then dispatches. `/v1/problems/<status>`
 * always answers that status.
 * @param {MockState} s @param {MockRequest} req @returns {MockResponse}
 */
export function handleApi(s, req) {
  s.counters.requests += 1;
  const sub = req.path.replace(/^\/v1/, '');
  const forced = /^\/problems\/(\d{3})$/.exec(sub)?.[1];
  if (forced) return problem(Number(forced), 'mock_forced', `forced ${forced}`);
  const fail = s.knobs.failNext;
  if (fail && !sub.startsWith('/auth/')) {
    if (--fail.count <= 0) s.knobs.failNext = null;
    return problem(fail.status, fail.code, 'injected by /__mock/fail-next');
  }
  const route = API[`${req.method} ${sub}`];
  if (route) return route(s, req);
  if (sub === '/issues' || sub.startsWith('/issues/'))
    return authorized(s, req) ? issuesRoute(s, req) : UNAUTH();
  return problem(404, 'not_found', `no mock for ${req.method} ${sub}`);
}

/**
 * Control API for tests. `reset` replaces every field of the state in place.
 * @param {MockState} s @param {MockRequest} req @returns {MockResponse}
 */
export function handleControl(s, req) {
  const op = req.path.replace(/^\/__mock\//, '');
  const b = req.body ?? {};
  if (op === 'latency') s.knobs.latencyMs = Math.max(0, Number(b.ms) || 0);
  else if (op === 'fail-next')
    s.knobs.failNext = {
      status: Number(b.status) || 500,
      code: String(b.code ?? 'mock_failure'),
      count: Number(b.count) || 1,
    };
  else if (op === 'expire-token') s.tokens.clear();
  else if (op === 'reset') Object.assign(s, createState());
  else if (op !== 'state') return problem(404, 'not_found', `unknown control op ${op}`);
  return json({ counters: s.counters, knobs: s.knobs, tokens: s.tokens.size });
}
