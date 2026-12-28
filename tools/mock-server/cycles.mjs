// Cycles routes of the mock API (contract tag `cycles`, planning-cycles.yaml): list, create, get, delete,
// capacity and completion preview, with the shapes of the generated client. Pure: state and request in, response out.

/** @typedef {import('./state.mjs').MockState} MockState */
/** @typedef {import('./routes.mjs').MockRequest} MockRequest */
/** @typedef {import('./routes.mjs').MockResponse} MockResponse */

const DAY = 86_400_000;
const iso = (/** @type {number} */ ms) => new Date(ms).toISOString().replace('.000Z', 'Z');

/** @param {{ number: number, state: string, teamId: string, startMs: number, counters?: Record<string, number> }} o */
function cycle({ number, state, teamId, startMs, counters }) {
  const ends = startMs + 14 * DAY;
  return {
    id: `00000000-0000-4000-8000-0000000000${String(number).padStart(2, '0')}`,
    team_id: teamId,
    number,
    name: number === 2 ? 'Spring push' : null,
    description: null,
    state,
    capacity_unit: 'points',
    starts_at: iso(startMs),
    ends_at: iso(ends),
    cooldown_ends_at: iso(ends + 2 * DAY),
    counters: counters ?? {},
    created_at: iso(startMs - 30 * DAY),
    updated_at: iso(startMs - DAY),
    version: 1,
  };
}

/** The two teams of the mock: ENG has a past, a current and an upcoming cycle; OPS has none. @returns {object[]} */
export function seedCycles() {
  const t0 = Date.parse('2026-12-01T00:00:00Z');
  return [
    cycle({
      number: 1,
      state: 'completed',
      teamId: 'team-1',
      startMs: t0 - 28 * DAY,
      counters: { scope_count: 10, completed_count: 9 },
    }),
    cycle({
      number: 2,
      state: 'current',
      teamId: 'team-1',
      startMs: t0 - 7 * DAY,
      counters: {
        scope_count: 8,
        completed_count: 3,
        started_count: 2,
      },
    }),
    cycle({
      number: 3,
      state: 'upcoming',
      teamId: 'team-1',
      startMs: t0 + 20 * DAY,
      counters: { scope_count: 0, completed_count: 0 },
    }),
  ];
}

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

/** @param {MockState} s @param {MockRequest} req @returns {MockResponse} */
function list(s, req) {
  const team = req.query.get('team_id');
  if (!team) return fail(400, 'validation_failed', 'team_id is required');
  const states = req.query.getAll('state');
  const first = Number(req.query.get('first') ?? 50);
  const rows = s.cycles
    .filter((c) => c.team_id === team && !c.deleted && (!states.length || states.includes(c.state)))
    .sort((a, b) =>
      req.query.get('order') === 'starts_at_asc' ? a.number - b.number : b.number - a.number,
    );
  const nodes = rows.slice(0, first);
  return {
    status: 200,
    body: { nodes, page_info: { end_cursor: null, has_next_page: rows.length > first } },
  };
}

/** @param {MockState} s @param {MockRequest} req @returns {MockResponse} */
function create(s, req) {
  const b = req.body ?? {};
  if (!b.team_id || !b.starts_at || !b.ends_at)
    return fail(400, 'validation_failed', 'team_id, starts_at and ends_at are required');
  if (Date.parse(b.ends_at) <= Date.parse(b.starts_at))
    return fail(422, 'validation_failed', 'ends_at must be after starts_at');
  const mine = s.cycles.filter((c) => c.team_id === b.team_id && !c.deleted);
  const clash = mine.some(
    (c) =>
      Date.parse(b.starts_at) < Date.parse(c.ends_at) &&
      Date.parse(b.ends_at) > Date.parse(c.starts_at),
  );
  if (clash) return fail(409, 'cycle_overlap');
  const number = Math.max(0, ...mine.map((c) => c.number)) + 1;
  const made = cycle({
    number,
    state: 'upcoming',
    teamId: b.team_id,
    startMs: Date.parse(b.starts_at),
  });
  Object.assign(made, {
    ends_at: b.ends_at,
    name: b.name ?? null,
    description: b.description ?? null,
  });
  made.id = `00000000-0000-4000-8000-0000000001${String(number).padStart(2, '0')}`;
  s.cycles.push(made);
  return { status: 201, body: { cycle: made, last_sync_id: s.cycles.length, success: true } };
}

/** @param {MockState} s @param {string} id */
const find = (s, id) => s.cycles.find((c) => c.id === id && !c.deleted);

/** @param {MockState} s @param {MockRequest} req @param {string} id @param {string | undefined} sub @returns {MockResponse} */
function one(s, req, id, sub) {
  const c = find(s, id);
  if (!c) return fail(404, 'not_found', `cycle ${id} does not exist`);
  if (!sub && req.method === 'GET') return { status: 200, body: c };
  if (!sub && req.method === 'DELETE') {
    if (c.state !== 'upcoming') return fail(409, 'cycle_started');
    if ((c.counters.scope_count ?? 0) > 0) return fail(409, 'cycle_has_issues');
    c.deleted = true;
    return { status: 204, body: null };
  }
  if (sub === 'capacity' && req.method === 'GET') {
    const rows =
      c.state === 'upcoming'
        ? []
        : [
            {
              user_id: 'user-1',
              unit: 'points',
              capacity: 10,
              effective_capacity: 10,
              planned: 12,
              over_capacity: true,
            },
            {
              user_id: 'user-2',
              unit: 'points',
              capacity: 8,
              effective_capacity: 8,
              planned: 5,
              over_capacity: false,
            },
          ];
    return {
      status: 200,
      body: { capacity_total: rows.length ? 18 : 0, planned_total: rows.length ? 17 : 0, rows },
    };
  }
  if (sub === 'complete-preview' && req.method === 'GET') {
    const left = (c.counters.scope_count ?? 0) - (c.counters.completed_count ?? 0);
    return {
      status: 200,
      body: {
        cycle_id: c.id,
        default_action: 'rollover',
        issues: [],
        page_info: { end_cursor: null, has_next_page: false },
        unfinished_count: left,
        will_create_target: true,
      },
    };
  }
  return fail(404, 'not_found', `no mock for ${req.method} ${req.path}`);
}

/** Dispatches `/cycles...`; null when the path is not a cycles path. @param {MockState} s @param {MockRequest} req @param {string} sub path without `/v1` @returns {MockResponse | null} */
export function cyclesRoute(s, req, sub) {
  const m = /^\/cycles(?:\/([^/]+)(?:\/([a-z-]+))?)?$/.exec(sub);
  if (!m) return null;
  const [, id, rest] = m;
  if (!id)
    return req.method === 'GET'
      ? list(s, req)
      : req.method === 'POST'
        ? create(s, req)
        : fail(404, 'not_found');
  return one(s, req, id, rest);
}
