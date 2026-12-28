// Planning versions (releases) routes of the mock API (contract tag `versions`): list, create, get, patch, delete and
// the issue scope, with the shapes of the generated client. Pure: state and request in, response out.

/** @typedef {import('./state.mjs').MockState} MockState */
/** @typedef {import('./routes.mjs').MockRequest} MockRequest */
/** @typedef {import('./routes.mjs').MockResponse} MockResponse */

const STAMP = '2026-11-01T00:00:00Z';
const COMMON = { 'content-type': 'application/problem+json' };
/** @param {number} status @param {string} code @param {string} [detail] @returns {MockResponse} */
const fail = (status, code, detail) => ({
  status,
  headers: COMMON,
  body: {
    type: `https://draqen.dev/problems/${code}`,
    title: code,
    status,
    code,
    ...(detail && { detail }),
  },
});

/** @param {number} n @param {object} more */
const version = (n, more) => ({
  id: `00000000-0000-4000-8000-0000000002${String(n).padStart(2, '0')}`,
  name: `v${n}`,
  scope_type: 'workspace',
  state: 'planned',
  description: null,
  start_date: null,
  release_date: null,
  team_id: null,
  project_id: null,
  issue_count: 0,
  done_count: 0,
  unresolved_count: 0,
  hidden_count: 0,
  progress_pct: 0,
  created_at: STAMP,
  updated_at: STAMP,
  version: 1,
  ...more,
});

/** One released, one in progress and one planned version, and an archived one. @returns {object[]} */
export function seedVersions() {
  return [
    version(1, {
      name: 'Aurora 1.0',
      state: 'released',
      release_date: '2026-11-20',
      released_at: '2026-11-20T10:00:00Z',
      issue_count: 6,
      done_count: 6,
      progress_pct: 100,
    }),
    version(2, {
      name: 'Aurora 1.1',
      state: 'in_progress',
      scope_type: 'team',
      team_id: 'team-1',
      description: 'Stability work and small requests.',
      start_date: '2026-12-01',
      release_date: '2027-01-15',
      issue_count: 4,
      done_count: 1,
      unresolved_count: 3,
      progress_pct: 25,
    }),
    version(3, { name: 'Aurora 2.0', release_date: '2027-03-01' }),
    version(4, { name: 'Legacy 0.9', state: 'archived', archived_at: STAMP }),
  ];
}

/** Issues in the fix scope of Aurora 1.1 and the affects scope of Aurora 1.0. */
const ISSUES = {
  fix: [
    ['ENG-1', 'Crash on startup', 'completed'],
    ['ENG-2', 'Slow search', 'in_progress'],
    ['ENG-3', 'Wrong total in the report', 'unstarted'],
    ['ENG-4', 'Broken link in the footer', 'unstarted'],
  ],
  affects: [['ENG-9', 'Old export fails', 'in_progress']],
};

/** @param {MockState} s @param {MockRequest} req @returns {MockResponse} */
function list(s, req) {
  const states = req.query.getAll('state').flatMap((x) => x.split(','));
  const q = (req.query.get('q') ?? '').toLowerCase();
  const archived = req.query.get('include_archived') === 'true';
  const first = Number(req.query.get('first') ?? 50);
  const rows = s.versions.filter(
    (v) =>
      !v.deleted &&
      (archived || v.state !== 'archived') &&
      (!states.length || states.includes(v.state)) &&
      (!q || v.name.toLowerCase().includes(q)),
  );
  return {
    status: 200,
    body: {
      nodes: rows.slice(0, first),
      page_info: { end_cursor: null, has_next_page: rows.length > first },
    },
  };
}

/** @param {MockState} s @param {MockRequest} req @returns {MockResponse} */
function create(s, req) {
  const b = req.body ?? {};
  if (!b.name || !b.scope_type)
    return fail(422, 'validation_failed', 'name and scope_type are required');
  if (b.release_date && b.start_date && b.release_date < b.start_date)
    return fail(422, 'validation_failed', 'release_date must not be before start_date');
  const taken = s.versions.some(
    (v) =>
      !v.deleted &&
      v.scope_type === b.scope_type &&
      (v.team_id ?? null) === (b.team_id ?? null) &&
      v.name.toLowerCase() === String(b.name).toLowerCase(),
  );
  if (taken) return fail(409, 'version_name_taken');
  const made = version(s.versions.length + 1, {
    name: b.name,
    scope_type: b.scope_type,
    team_id: b.team_id ?? null,
    project_id: b.project_id ?? null,
    description: b.description ?? null,
    start_date: b.start_date ?? null,
    release_date: b.release_date ?? null,
  });
  s.versions.push(made);
  return { status: 201, body: { version: made, last_sync_id: s.versions.length, success: true } };
}

/** @param {MockRequest} req @param {any} v @returns {MockResponse} */
function patch(req, v) {
  const b = req.body ?? {};
  if (b.expected_version !== undefined && b.expected_version !== v.version)
    return fail(409, 'version_conflict');
  if (b.name !== undefined && !String(b.name).trim()) return fail(422, 'validation_failed');
  for (const k of ['name', 'description', 'start_date', 'release_date', 'state'])
    if (b[k] !== undefined) v[k] = b[k];
  v.version += 1;
  return { status: 200, body: { version: v, last_sync_id: v.version, success: true } };
}

/** @param {MockRequest} req @param {any} v @returns {MockResponse} */
function issues(req, v) {
  const kind = req.query.get('kind') ?? 'fix';
  const mine =
    v.name === 'Aurora 1.1' && kind === 'fix'
      ? ISSUES.fix
      : v.name === 'Aurora 1.0' && kind === 'affects'
        ? ISSUES.affects
        : [];
  return {
    status: 200,
    body: {
      nodes: mine.map(([identifier, title, status_category], i) => ({
        id: `00000000-0000-4000-8000-0000000003${String(i).padStart(2, '0')}`,
        identifier,
        title,
        status_category,
        status_id: `status-${status_category}`,
      })),
      page_info: { end_cursor: null, has_next_page: false },
      hidden_count: v.hidden_count,
    },
  };
}

/** @param {MockState} s @param {MockRequest} req @param {string} id @param {string | undefined} sub @returns {MockResponse} */
function one(s, req, id, sub) {
  const v = s.versions.find((x) => x.id === id && !x.deleted);
  if (!v) return fail(404, 'not_found', `version ${id} does not exist`);
  if (sub === 'issues' && req.method === 'GET') return issues(req, v);
  if (sub) return fail(404, 'not_found', `no mock for ${req.method} ${req.path}`);
  if (req.method === 'GET') return { status: 200, body: v };
  if (req.method === 'PATCH') return patch(req, v);
  if (req.method === 'DELETE') {
    if (v.state === 'released') return fail(409, 'release_published');
    v.deleted = true;
    return { status: 204, body: null };
  }
  return fail(404, 'not_found');
}

/** Dispatches `/versions...`; null when the path is not a versions path. @param {MockState} s @param {MockRequest} req @param {string} sub path without `/v1` @returns {MockResponse | null} */
export function versionsRoute(s, req, sub) {
  const m = /^\/versions(?:\/([^/]+)(?:\/([a-z-]+))?)?$/.exec(sub);
  if (!m) return null;
  const [, id, rest] = m;
  if (id) return one(s, req, id, rest);
  if (req.method === 'GET') return list(s, req);
  return req.method === 'POST' ? create(s, req) : fail(404, 'not_found');
}
