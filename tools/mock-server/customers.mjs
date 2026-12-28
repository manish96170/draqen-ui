// Customer routes of the mock API (contract tag `customers`): list with search, sort and keyset paging, create, get,
// patch with a version check, archive, summary, contacts, domains, notes and tiers, with the shapes of the generated client.
// Pure: state and request in, response out.

/** @typedef {import('./state.mjs').MockState} MockState */
/** @typedef {import('./routes.mjs').MockRequest} MockRequest */
/** @typedef {import('./routes.mjs').MockResponse} MockResponse */

import { profileOf } from '../../src/features/auth/gate/mock-provider.js';

const STAMP = '2026-11-01T00:00:00Z';
const COMMON = { 'content-type': 'application/problem+json' };
const TIER = '00000000-0000-4000-8000-000000000b01';
/** @param {number} status @param {string} code @returns {MockResponse} */
const fail = (status, code) => ({
  status,
  headers: COMMON,
  body: { type: `https://draqen.dev/problems/${code}`, title: code, status, code },
});

/** @param {number} n @param {object} more */
const customer = (n, more) => ({
  id: `00000000-0000-4000-8000-0000000004${String(n).padStart(2, '0')}`,
  name: `Customer ${n}`,
  slug: `customer-${n}`,
  status: 'active',
  tier_id: TIER,
  tier: { id: TIER, key: 'standard', name: 'Standard', sort_key: 'a', version: 1 },
  website_url: null,
  open_issue_count: 0,
  breached_open_count: 0,
  health_band: null,
  health_score: null,
  last_activity_at: null,
  created_at: STAMP,
  updated_at: STAMP,
  version: 1,
  ...more,
});

/** Four named customers (one archived) and filler rows, so the list needs a second page. @returns {object[]} */
export function seedCustomers() {
  const named = [
    customer(1, {
      name: 'Acme Corp',
      website_url: 'https://acme.example.test',
      open_issue_count: 5,
      breached_open_count: 1,
      health_band: 'at_risk',
      health_score: 38,
      last_activity_at: '2026-12-20T09:00:00Z',
      contract_end: '2027-03-31',
      arr_base: { cents: 12000000, currency: 'USD' },
    }),
    customer(2, {
      name: 'Globex',
      open_issue_count: 2,
      health_band: 'good',
      health_score: 86,
      last_activity_at: '2026-12-22T09:00:00Z',
      arr_base: { cents: 4500000, currency: 'USD' },
    }),
    customer(3, { name: 'Initech', status: 'prospect', health_band: 'watch', health_score: 61 }),
    customer(4, { name: 'Legacy Ltd', status: 'archived', archived_at: STAMP }),
  ];
  const filler = Array.from({ length: 48 }, (_, i) =>
    customer(i + 5, { name: `Filler ${String(i + 1).padStart(2, '0')}` }),
  );
  return [...named, ...filler];
}

/** Permissions of the bearer: a `mock:<email>` host token adopts that identity, any other token holds none. @param {MockRequest} req @returns {string[]} */
const permsOf = (req) => {
  const m = /^Bearer mock:(.+)$/i.exec(req.headers.authorization ?? '');
  return m ? profileOf(m[1]).permissions : [];
};

/** ARR is returned only to a caller with customer.financial.read who asked for `include=financial`. @param {MockRequest} req @param {any} c */
function shape(req, c) {
  const allowed =
    permsOf(req).includes('customer.financial.read') &&
    (req.query.get('include') ?? '').split(',').includes('financial');
  if (allowed) return c;
  const { arr: _arr, arr_base: _base, ...rest } = c;
  return rest;
}

/** @param {MockState} s */
const live = (s) => s.customers.filter((c) => !c.deleted);

const SORT = /** @type {Record<string, (c: any) => any>} */ ({
  name: (c) => c.name.toLowerCase(),
  last_activity_at: (c) => c.last_activity_at ?? '',
  open_issue_count: (c) => c.open_issue_count ?? 0,
  health_score: (c) => c.health_score ?? -1,
  created_at: (c) => c.created_at,
});

/** @param {MockState} s @param {MockRequest} req @returns {MockResponse} */
function list(s, req) {
  const q = (req.query.get('q') ?? '').toLowerCase();
  const archived = req.query.get('include_archived') === 'true';
  const key = SORT[req.query.get('order_by') ?? 'name'] ?? SORT.name;
  const dir = req.query.get('order_dir') === 'desc' ? -1 : 1;
  const first = Math.min(Number(req.query.get('first') ?? 50), 250);
  const start = Number(req.query.get('after') ?? 0) || 0;
  const rows = live(s)
    .filter(
      (c) => (archived || c.status !== 'archived') && (!q || c.name.toLowerCase().includes(q)),
    )
    .sort((a, b) => (key(a) > key(b) ? dir : key(a) < key(b) ? -dir : 0));
  const end = start + first;
  const count = req.query.get('count') === 'true';
  return {
    status: 200,
    body: {
      nodes: rows.slice(start, end).map((c) => shape(req, c)),
      page_info: {
        end_cursor: end < rows.length ? String(end) : null,
        has_next_page: end < rows.length,
        ...(count && { total_count: rows.length }),
      },
    },
  };
}

/** @param {MockState} s @param {MockRequest} req @returns {MockResponse} */
function create(s, req) {
  const b = req.body ?? {};
  if (!String(b.name ?? '').trim()) return fail(422, 'validation_failed');
  if (live(s).some((c) => c.name.toLowerCase() === String(b.name).toLowerCase()))
    return fail(409, 'conflict');
  const made = customer(s.customers.length + 1, {
    name: b.name,
    status: b.status ?? 'active',
    website_url: b.website_url ?? null,
    tier_id: b.tier_id ?? TIER,
  });
  s.customers.push(made);
  return {
    status: 201,
    body: { customer: shape(req, made), last_sync_id: s.customers.length, success: true },
  };
}

/** @param {MockRequest} req @param {any} c @returns {MockResponse} */
function patch(req, c) {
  const b = req.body ?? {};
  if (b.expected_version !== undefined && b.expected_version !== c.version)
    return fail(409, 'conflict');
  if (b.name !== undefined && !String(b.name).trim()) return fail(422, 'validation_failed');
  for (const k of ['name', 'website_url', 'status', 'tier_id']) if (b[k] !== undefined) c[k] = b[k];
  c.version += 1;
  return { status: 200, body: { customer: shape(req, c), last_sync_id: c.version, success: true } };
}

const PEOPLE = [
  {
    id: 'p1',
    email: 'ada@acme.example.test',
    name: 'Ada Buyer',
    status: 'active',
    role: 'customer_admin',
    source: 'manual',
    version: 1,
  },
  {
    id: 'p2',
    email: 'lin@acme.example.test',
    name: null,
    status: 'invited',
    role: 'customer_user',
    source: 'invite',
    version: 1,
  },
];
const PAGE = { end_cursor: null, has_next_page: false };

/** @param {any} c @param {string} part @returns {MockResponse} */
function related(c, part) {
  const acme = c.name === 'Acme Corp';
  if (part === 'summary')
    return {
      status: 200,
      body: {
        open_issue_count: c.open_issue_count,
        breached_open_count: c.breached_open_count,
        open_requests: acme ? 3 : 0,
        closed_30d: acme ? 7 : 0,
      },
    };
  if (part === 'contacts')
    return {
      status: 200,
      body: {
        nodes: acme ? PEOPLE.map((p) => ({ ...p, customer_id: c.id })) : [],
        page_info: PAGE,
      },
    };
  if (part === 'domains')
    return {
      status: 200,
      body: {
        nodes: acme
          ? [
              {
                id: 'd1',
                domain: 'acme.example.test',
                create_contacts_from_email: false,
                verified_at: STAMP,
              },
            ]
          : [],
      },
    };
  if (part === 'notes')
    return {
      status: 200,
      body: {
        nodes: acme
          ? [
              {
                id: 'n1',
                author_id: 'u1',
                customer_id: c.id,
                is_pinned: false,
                created_at: STAMP,
                body: { json: {}, text: 'Renewal call booked for March.' },
              },
            ]
          : [],
        page_info: PAGE,
      },
    };
  return fail(404, 'not_found');
}

/** @param {MockState} s @param {MockRequest} req @param {string} id @param {string | undefined} sub @returns {MockResponse} */
function one(s, req, id, sub) {
  const c = live(s).find((x) => x.id === id || x.slug === id);
  if (!c) return fail(404, 'not_found');
  if (sub === 'archive' && req.method === 'POST') {
    c.status = 'archived';
    c.archived_at = STAMP;
    c.version += 1;
    return {
      status: 200,
      body: { customer: shape(req, c), last_sync_id: c.version, success: true },
    };
  }
  if (sub && req.method === 'GET') return related(c, sub);
  if (sub) return fail(404, 'not_found');
  if (req.method === 'GET')
    return { status: 200, body: { customer: shape(req, c), success: true } };
  return req.method === 'PATCH' ? patch(req, c) : fail(404, 'not_found');
}

/** Dispatches `/customers...` and `/customer-tiers`; null when the path is not a customers path. @param {MockState} s @param {MockRequest} req @param {string} sub path without `/v1` @returns {MockResponse | null} */
export function customersRoute(s, req, sub) {
  if (sub === '/customer-tiers' && req.method === 'GET')
    return {
      status: 200,
      body: {
        nodes: [
          { id: TIER, key: 'standard', name: 'Standard', sort_key: 'a', version: 1 },
          {
            id: '00000000-0000-4000-8000-000000000b02',
            key: 'enterprise',
            name: 'Enterprise',
            sort_key: 'b',
            version: 1,
          },
        ],
      },
    };
  const m = /^\/customers(?:\/([^/]+)(?:\/([a-z-]+))?)?$/.exec(sub);
  if (!m) return null;
  const [, id, rest] = m;
  if (id) return one(s, req, id, rest);
  if (req.method === 'GET') return list(s, req);
  return req.method === 'POST' ? create(s, req) : fail(404, 'not_found');
}
