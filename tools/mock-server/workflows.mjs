// Workflow routes of the mock API (contract tags `workflows`, `statuses` and `gates`, F06): get, draft patch, discard,
// validate, publish, archive, restore, gate types and status visibility. `listWorkflows` is not mounted in the real API
// and is not served here. Pure: state and request in, response out.

/** @typedef {import('./state.mjs').MockState} MockState */
/** @typedef {import('./routes.mjs').MockRequest} MockRequest */
/** @typedef {import('./routes.mjs').MockResponse} MockResponse */

export const WORKFLOW_ID = '00000000-0000-4000-8000-000000000a01';
const TS = '2026-11-01T00:00:00Z';
const sid = (/** @type {number} */ n) => `00000000-0000-4000-8000-000000000b0${n}`;
const tid = (/** @type {number} */ n) => `00000000-0000-4000-8000-000000000c0${n}`;

/** @param {number} n @param {[string, string, string]} def name, category, colour @param {object} [more] */
const status = (n, [name, category, color], more = {}) => ({
  id: sid(n),
  workflow_id: WORKFLOW_ID,
  name_default: name,
  name_i18n: { en: name },
  category,
  color,
  is_default: n === 1,
  sort_key: String(n),
  ...more,
});

/** @param {number} n @param {number | null} from @param {number} to @param {object} [more] */
const transition = (n, from, to, more = {}) => ({
  id: tid(n),
  from_status_id: from === null ? null : sid(from),
  to_status_id: sid(to),
  is_enabled: true,
  access_mode: 'everyone',
  gates: [],
  ...more,
});

/** @returns {any} the seeded workflow: four statuses, three transitions (one with a gate) and an open draft */
export function seedWorkflow() {
  const live = {
    statuses: [
      status(1, ['Todo', 'unstarted', '#8a8f98']),
      status(2, ['In progress', 'started', '#d99a00'], { sla_pause: { enabled: false } }),
      status(3, ['Waiting on customer', 'started', '#4f6bed'], { sla_pause: { enabled: true } }),
      status(4, ['Done', 'completed', '#2f9e44'], { customer_label: { en: 'Resolved' } }),
    ],
    transitions: [
      transition(1, 1, 2),
      transition(2, 2, 4, {
        access_mode: 'restricted',
        gates: [
          {
            id: '00000000-0000-4000-8000-000000000d01',
            transition_id: tid(2),
            gate_type: 'comment_required',
            config: {},
            is_enabled: true,
            position: 1,
          },
        ],
      }),
      transition(3, null, 3),
    ],
  };
  return {
    id: WORKFLOW_ID,
    name_default: 'Support',
    name_i18n: { en: 'Support' },
    archived_at: null,
    created_at: TS,
    updated_at: TS,
    published_version: 3,
    version: 3,
    usage: { teams: 2, issue_types: 3, issues: 41 },
    live,
    draft: null,
  };
}

/** @returns {{ id: string, hidden: object[] }[]} */
export const seedVisibility = () => [
  { id: sid(3), hidden: [{ subject_type: 'member_type', member_type: 'customer' }] },
];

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

/** @param {any} w @param {any} patch @returns {MockResponse | null} an error, or null when the ops applied to the draft */
function applyOps(w, patch) {
  const doc = w.draft.document;
  for (const { op, args } of patch.ops ?? []) {
    const s = doc.statuses.find((/** @type {any} */ x) => x.id === args.id);
    if (op === 'status.update') {
      if (!s) return fail(422, 'validation_failed', 'status not in the draft');
      if (args.name_i18n) {
        s.name_i18n = args.name_i18n;
        s.name_default = args.name_i18n.en ?? Object.values(args.name_i18n)[0];
      }
      if ('customer_label' in args) s.customer_label = args.customer_label ?? undefined;
    } else if (op === 'status.set_sla_pause') {
      if (!s) return fail(422, 'validation_failed', 'status not in the draft');
      s.sla_pause = { ...s.sla_pause, enabled: Boolean(args.enabled) };
    } else if (op === 'transition.upsert') {
      const t = doc.transitions.find((/** @type {any} */ x) => x.id === args.id);
      if (!t) return fail(422, 'validation_failed', 'transition not in the draft');
      t.is_enabled = args.is_enabled ?? t.is_enabled;
    } else return fail(422, 'validation_failed', `op ${op} is not served by the mock`);
  }
  return null;
}

/** @param {MockState} s @param {MockRequest} req @param {any} w @returns {MockResponse} */
function patchDraft(s, req, w) {
  const key = req.headers['idempotency-key'];
  const replay = key ? s.idempotent.get(`wf:${key}`) : undefined;
  if (replay) return replay;
  const b = req.body ?? {};
  if (!Array.isArray(b.ops) || b.ops.length === 0)
    return fail(422, 'validation_failed', 'ops are required');
  if (
    w.draft &&
    b.expected_draft_version !== undefined &&
    b.expected_draft_version !== w.draft.version
  )
    return fail(409, 'version_conflict', 'the draft changed');
  const keep = w.draft;
  if (!w.draft)
    w.draft = {
      id: '00000000-0000-4000-8000-000000000e01',
      base_version: w.version,
      status: 'open',
      version: 0,
      document: structuredClone(w.live),
    };
  const bad = applyOps(w, b);
  if (bad) {
    w.draft = keep;
    return bad;
  }
  w.draft.version += 1;
  const res = { status: 200, body: { draft: w.draft, published: false } };
  if (key) s.idempotent.set(`wf:${key}`, res);
  return res;
}

/** @param {MockState} s @param {MockRequest} req @param {string} id @param {string | undefined} sub @returns {MockResponse} */
function workflowRoute(s, req, id, sub) {
  const w = s.workflow;
  if (id !== w.id) return fail(404, 'not_found', `workflow ${id} does not exist`);
  const out = () => ({
    status: 200,
    body: {
      ...w,
      draft: undefined,
      ...(req.query.get('include') === 'draft' && w.draft && { draft: w.draft }),
    },
  });
  if (!sub && req.method === 'GET') return out();
  if (!sub && req.method === 'PATCH') return patchDraft(s, req, w);
  if (sub === 'draft' && req.method === 'DELETE') {
    w.draft = null;
    return { status: 204, body: null };
  }
  if (sub === 'validate' && req.method === 'POST')
    return {
      status: 200,
      body: {
        v: 1,
        ok: Boolean(w.draft),
        errors: w.draft ? [] : [{ code: 'workflow.no_draft', path: '/' }],
        warnings: w.draft ? [{ code: 'workflow.status_unreachable', path: '/statuses/2' }] : [],
      },
    };
  if (sub === 'publish' && req.method === 'POST') {
    if (!w.draft) return fail(422, 'nothing_to_publish');
    if (req.body?.expected_draft_version !== w.draft.version) return fail(409, 'version_conflict');
    w.live = w.draft.document;
    w.draft = null;
    w.version += 1;
    w.published_version += 1;
    return {
      status: 200,
      body: { version: w.version, published_version_id: '00000000-0000-4000-8000-000000000f01' },
    };
  }
  if ((sub === 'archive' || sub === 'restore') && req.method === 'POST') {
    w.archived_at = sub === 'archive' ? TS : null;
    return out();
  }
  return fail(404, 'not_found');
}

/** @param {MockState} s @param {MockRequest} req @param {string} id @returns {MockResponse} */
function visibilityRoute(s, req, id) {
  const team = req.method === 'GET' ? req.query.get('team_id') : req.body?.team_id;
  if (!team) return fail(422, 'validation_failed', 'team_id is required');
  const key = `${id}:${team}`;
  if (req.method === 'PUT') s.visibility.set(key, req.body.hidden_for ?? []);
  else if (!s.visibility.has(key))
    s.visibility.set(key, s.visibility0.find((v) => v.id === id)?.hidden ?? []);
  return { status: 200, body: { team_id: team, hidden_for: s.visibility.get(key) } };
}

/** Dispatches `/workflows/...`, `/statuses/{id}/visibility` and `/gate-types`; null when the path is none of them. @param {MockState} s @param {MockRequest} req @param {string} sub path without `/v1` @returns {MockResponse | null} */
export function workflowsRoute(s, req, sub) {
  if (sub === '/gate-types' && req.method === 'GET')
    return {
      status: 200,
      body: {
        nodes: [
          {
            key: 'required_fields',
            applicable_on: ['transition', 'create'],
            schema_version: 1,
            params_schema: {},
            available: true,
          },
          {
            key: 'comment_required',
            applicable_on: ['transition'],
            schema_version: 1,
            params_schema: {},
            available: true,
          },
          {
            key: 'pr_merged',
            applicable_on: ['transition'],
            schema_version: 1,
            params_schema: {},
            available: false,
          },
        ],
      },
    };
  const v = /^\/statuses\/([^/]+)\/visibility$/.exec(sub);
  if (v && (req.method === 'GET' || req.method === 'PUT')) return visibilityRoute(s, req, v[1]);
  const m = /^\/workflows\/([^/]+)(?:\/([a-z]+))?$/.exec(sub);
  return m ? workflowRoute(s, req, m[1], m[2]) : null;
}
