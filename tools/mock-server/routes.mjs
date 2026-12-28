// Route table of the mock API: problem+json errors, a mock session, a few entity endpoints and the control
// API (`/__mock/*`) with a latency and a failure knob. Pure: a request goes in, a response comes out.
import { applyPatch, viewOf } from '../../src/platform/prefs-ui/prefs-model.js';
import { customersRoute } from './customers.mjs';
import { cyclesRoute } from './cycles.mjs';
import { fieldsRoute } from './fields.mjs';
import { createState, issueToken } from './state.mjs';
import { versionsRoute } from './versions.mjs';
import { workflowsRoute } from './workflows.mjs';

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

/** Any bearer token: a host-managed session brings its own token, which the mock cannot have issued. @param {MockRequest} req */
const hasBearer = (req) => /^Bearer .+/i.test(req.headers.authorization ?? '');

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

/** `PATCH /v1/me/prefs`: the shared prefs model decides (null resets, locked 422, stale version 409 with the current view). @param {MockState} s @param {MockRequest} req */
function patchPrefs(s, req) {
  if (!authorized(s, req)) return UNAUTH();
  const key = req.headers['idempotency-key'];
  const replay = key ? s.idempotent.get(`prefs:${key}`) : undefined;
  if (replay) return replay;
  const out = applyPatch(s.prefs, req.body ?? {});
  if (out.ok) {
    const res = json(out.view);
    if (key) s.idempotent.set(`prefs:${key}`, res);
    return res;
  }
  return problem(out.status, out.code, undefined, {
    ...(out.fields && { fields: out.fields }),
    ...(out.current && { extensions: { current: out.current } }),
  });
}

const TELEMETRY_KINDS = ['error', 'vital', 'timing', 'event'];
const TELEMETRY_MAX_BYTES = 64 * 1024;
const EVENT_KEYS = ['t', 'kind', 'name', 'value', 'route_id', 'request_id', 'code', 'attrs'];

/** @param {unknown} v @param {number} max */
const text = (v, max) => typeof v === 'string' && v.length <= max;

/** @param {Record<string, any>} e @returns {string | null} */
function badFields(e) {
  const stray = Object.keys(e).find((k) => !EVENT_KEYS.includes(k));
  if (stray) return `field ${stray} is not allowed`;
  if (!Number.isInteger(e.t)) return 't must be an integer';
  if (!text(e.name, 64) || !e.name) return 'name is required (max 64)';
  if (e.kind !== undefined && !TELEMETRY_KINDS.includes(e.kind)) return 'unknown kind';
  if (e.value !== undefined && !Number.isFinite(e.value)) return 'value must be a number';
  const long = ['route_id', 'request_id', 'code'].find(
    (k) => e[k] !== undefined && !text(e[k], 64),
  );
  return long ? `${long} must be a string (max 64)` : null;
}

/** @param {any} attrs @returns {string | null} */
function badAttrs(attrs) {
  if (attrs === undefined) return null;
  if (!attrs || typeof attrs !== 'object' || Object.keys(attrs).length > 12)
    return 'attrs must be an object of at most 12 entries';
  const nested = Object.values(attrs).some(
    (v) => !['string', 'number', 'boolean'].includes(typeof v),
  );
  return nested ? 'attrs values must be strings, numbers or booleans' : null;
}

/** @param {any} e @returns {string | null} the first problem with one event (contract `UiTelemetryBatch`) */
const badEvent = (e) =>
  !e || typeof e !== 'object' ? 'event must be an object' : (badFields(e) ?? badAttrs(e.attrs));

/** Validates like the real sink (<= 100 events, <= 64 KB, allow-listed fields) and keeps what it accepted. @param {MockState} s @param {MockRequest} req */
function postTelemetry(s, req) {
  if (!/^Bearer .+/i.test(req.headers.authorization ?? '')) return UNAUTH();
  const b = req.body;
  const size = JSON.stringify(b ?? null).length;
  const bad =
    size > TELEMETRY_MAX_BYTES
      ? 'body is over 64 KB'
      : !b || !text(b.session_id, 36) || !text(b.app_version, 32)
        ? 'session_id and app_version are required'
        : !Array.isArray(b.events) || b.events.length > 100
          ? 'events must be an array of at most 100'
          : b.events.map(badEvent).find(Boolean);
  if (bad) return problem(400, 'validation_failed', bad);
  s.telemetry.batches += 1;
  s.telemetry.events.push(...b.events);
  return { status: 202, body: null };
}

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
    hasBearer(req)
      ? json({
          items: [{ id: 'example.nav', route: '/_example', group: 'dev' }],
          sections: [
            {
              id: 'teams',
              collapsed: false,
              hidden: false,
              teams: s.teams.map((t) => ({ ...t, items: [] })),
            },
          ],
        })
      : UNAUTH(),
  'GET /me/prefs': (s, req) => (authorized(s, req) ? json(viewOf(s.prefs)) : UNAUTH()),
  'PATCH /me/prefs': patchPrefs,
  'POST /telemetry/ui': postTelemetry,
  'GET /teams': (s, req) => (authorized(s, req) ? json({ items: s.teams }) : UNAUTH()),
};

/** Bearer-guarded planning route groups, each dispatching to its own module; null when none matches. @param {MockState} s @param {MockRequest} req @param {string} sub @returns {MockResponse | null} */
function planningRoute(s, req, sub) {
  const groups =
    /** @type {[RegExp, (s: MockState, r: MockRequest, p: string) => MockResponse | null][]} */ ([
      [/^\/cycles/, cyclesRoute],
      [/^\/(fields|field-configs)/, fieldsRoute],
      [/^\/(workflows|statuses|gate-types)(\/|$)/, workflowsRoute],
      [/^\/versions/, versionsRoute],
      [/^\/customer(s|-tiers)(\/|$)/, customersRoute],
    ]);
  const group = groups.find(([re]) => re.test(sub));
  if (!group) return null;
  return hasBearer(req) ? group[1](s, req, sub) : UNAUTH();
}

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
  const planning = planningRoute(s, req, sub);
  if (planning) return planning;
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
  return json({
    counters: s.counters,
    knobs: s.knobs,
    tokens: s.tokens.size,
    telemetry: s.telemetry,
  });
}
