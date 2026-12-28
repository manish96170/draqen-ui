// Fields routes of the mock API (contract tags `fields` and `field-configs`, F06): list, create, get, patch, options,
// archive, restore, usage, and the read-only configuration matrix with its draft discard. Pure: state and request in,
// response out.

/** @typedef {import('./state.mjs').MockState} MockState */
/** @typedef {import('./routes.mjs').MockRequest} MockRequest */
/** @typedef {import('./routes.mjs').MockResponse} MockResponse */

const TS = '2026-11-01T00:00:00Z';

/** @param {string} key @param {string} name @param {string} type @param {object} [more] */
const builtin = (key, name, type, more = {}) => ({
  id: null,
  key,
  field: key,
  kind: 'builtin',
  archived: false,
  name_i18n: { en: name },
  type,
  version: 1,
  ...more,
});

/** @param {{ id: string, key: string, name?: string, type: string } & Record<string, any>} o */
const custom = ({ id, key, name = '', type, ...more }) => ({
  id,
  key,
  field: `custom.${key}`,
  kind: 'custom',
  archived: false,
  name_i18n: { en: name },
  description_i18n: {},
  type,
  entity_type: 'issue',
  schema_version: 1,
  created_at: TS,
  updated_at: TS,
  version: 1,
  ...more,
});

/** @param {string} key @param {string} label @param {number} n */
const option = (key, label, n) => ({
  id: `00000000-0000-4000-8000-0000000002${String(n).padStart(2, '0')}`,
  key,
  label_i18n: { en: label },
  sort_key: String(n),
  archived_at: null,
});

/** @returns {object[]} the fields of the mock: three built-in, one role, three custom (one archived) */
export function seedFields() {
  return [
    builtin('title', 'Title', 'text'),
    builtin('priority', 'Priority', 'select'),
    builtin('due_date', 'Due date', 'date'),
    builtin('developer', 'Developer', 'user', { kind: 'role', is_role_field: true }),
    custom({
      id: '00000000-0000-4000-8000-000000000101',
      key: 'customer_tier',
      name: 'Customer tier',
      type: 'select',
      options: [option('gold', 'Gold', 1), option('silver', 'Silver', 2)],
    }),
    custom({
      id: '00000000-0000-4000-8000-000000000102',
      key: 'story_points',
      name: 'Story points',
      type: 'number',
    }),
    custom({
      id: '00000000-0000-4000-8000-000000000103',
      key: 'legacy_ref',
      name: 'Legacy reference',
      type: 'text',
      archived: true,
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
  const kind = req.query.get('kind');
  const withArchived = req.query.get('include_archived') === 'true';
  const first = Number(req.query.get('first') ?? 50);
  const rows = s.fields.filter((f) => (!kind || f.kind === kind) && (withArchived || !f.archived));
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
  if (!b.key || !b.type || !b.name_i18n)
    return fail(422, 'validation_failed', 'key, type and name_i18n are required');
  if (!/^[a-z][a-z0-9_]{0,62}$/.test(b.key)) return fail(422, 'validation_failed', 'bad key');
  if (s.fields.some((f) => f.key === b.key)) return fail(409, 'duplicate', 'key already exists');
  const n = s.fields.length + 1;
  const made = custom({
    id: `00000000-0000-4000-8000-0000000001${String(n).padStart(2, '0')}`,
    key: b.key,
    type: b.type,
    name_i18n: b.name_i18n,
    description_i18n: b.description_i18n ?? {},
    options: (b.options ?? []).map((/** @type {any} */ o, /** @type {number} */ i) => ({
      ...option(o.key, '', n * 10 + i),
      label_i18n: o.label_i18n,
    })),
  });
  s.fields.push(made);
  return { status: 201, body: made };
}

/** @param {MockRequest} req @param {any} f @param {string | undefined} sub @returns {MockResponse} */
function change(req, f, sub) {
  if (f.kind === 'builtin') return fail(409, 'conflict', 'built-in fields cannot change');
  const b = req.body ?? {};
  if (sub === 'archive' || sub === 'restore') {
    f.archived = sub === 'archive';
  } else if (sub === 'options') {
    if (b.expected_version !== f.version) return fail(409, 'version_conflict');
    f.options = (b.options ?? []).map((/** @type {any} */ o, /** @type {number} */ i) => ({
      ...option(o.key, '', i + 1),
      id: o.id ?? option(o.key, '', i + 1).id,
      label_i18n: o.label_i18n,
    }));
  } else {
    if (b.expected_version !== f.version) return fail(409, 'version_conflict');
    Object.assign(f, {
      ...(b.name_i18n && { name_i18n: b.name_i18n }),
      ...(b.description_i18n && { description_i18n: b.description_i18n }),
    });
  }
  f.version += 1;
  f.updated_at = TS;
  return { status: 200, body: f };
}

/** @param {MockState} s @param {MockRequest} req @param {string} id @param {string | undefined} sub @returns {MockResponse} */
function one(s, req, id, sub) {
  const f = s.fields.find((x) => x.id === id);
  if (!f) return fail(404, 'not_found', `field ${id} does not exist`);
  if (!sub && req.method === 'GET') return { status: 200, body: f };
  if (sub === 'usage' && req.method === 'GET')
    return {
      status: 200,
      body: {
        issues_with_value: { count: f.key === 'customer_tier' ? 120 : 0, estimated: false },
        references:
          f.key === 'customer_tier'
            ? [{ referrer_type: 'view', referrer_id: 'view-1', name: 'Gold customers' }]
            : [],
      },
    };
  const writes = (!sub && req.method === 'PATCH') || (sub && req.method !== 'GET');
  return writes ? change(req, f, sub) : fail(404, 'not_found');
}

/** @param {MockState} s @returns {MockResponse} */
function matrix(s) {
  const cell = (/** @type {any} */ value, /** @type {string} */ source = 'default') => ({
    value,
    source,
  });
  const rows = s.fields
    .filter((f) => !f.archived)
    .map((f) => ({
      field: f.field,
      name: f.name_i18n.en,
      kind: f.kind,
      type: f.type,
      archived: false,
      cells: {
        is_visible: cell(true),
        required: cell(f.key === 'title', f.key === 'title' ? 'workspace' : 'default'),
        customer_visible: cell(false),
        customer_editable: cell(false),
      },
    }));
  return {
    status: 200,
    body: {
      fields_epoch: 1,
      scope: { scope: 'workspace' },
      rows,
      draft: s.fieldDraft ? { id: 'draft-1', version: 1, changed_cells: s.fieldDraft } : null,
    },
  };
}

/** Dispatches `/fields...` and `/field-configs...`; null when the path is not one of them. @param {MockState} s @param {MockRequest} req @param {string} sub path without `/v1` @returns {MockResponse | null} */
export function fieldsRoute(s, req, sub) {
  if (sub === '/field-configs' && req.method === 'GET') return matrix(s);
  if (sub === '/field-configs/draft' && req.method === 'DELETE') {
    s.fieldDraft = 0;
    return { status: 204, body: null };
  }
  const m = /^\/fields(?:\/([^/]+)(?:\/([a-z-]+))?)?$/.exec(sub);
  if (!m) return null;
  const [, id, rest] = m;
  if (id) return one(s, req, id, rest);
  if (req.method === 'GET') return list(s, req);
  return req.method === 'POST' ? create(s, req) : fail(404, 'not_found');
}
