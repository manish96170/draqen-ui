// Pure helpers of the customers page: list arguments, filtering, labels and error mapping. No React.

/** @typedef {import('../../platform/api/generated/customers').Customer} Customer */
/** @typedef {{ q: string, state: string, orderBy: string, orderDir: 'asc' | 'desc' }} Filters */

export const STATUSES = /** @type {const} */ (['prospect', 'active', 'churned', 'archived']);
export const WRITABLE_STATUSES = /** @type {const} */ (['prospect', 'active', 'churned']);
export const NO_FILTERS = /** @type {Filters} */ ({
  q: '',
  state: 'live',
  orderBy: 'name',
  orderDir: 'asc',
});
export const ORDERS = /** @type {const} */ ([
  'name',
  'last_activity_at',
  'open_issue_count',
  'health_score',
  'created_at',
]);
export const FINANCIAL = 'customer.financial.read';

/** @param {Filters} f */
export const isFiltered = (f) => f.q.trim() !== '' || f.state !== NO_FILTERS.state;

/** The `include` csv of the list and the detail: financial fields only for callers who may read them. @param {string[]} permissions */
export const includeOf = (permissions) =>
  permissions.includes(FINANCIAL) ? 'tier,financial' : 'tier';

/** The arguments of listCustomers. Archived customers are only fetched for the "all" and "archived" states.
 * @param {Filters} f @param {string[]} permissions @param {string} [after] */
export function listArgs(f, permissions, after) {
  return {
    first: 50,
    count: true,
    ...(after && { after }),
    ...(f.q.trim() && { q: f.q.trim() }),
    orderBy: /** @type {any} */ (f.orderBy),
    orderDir: f.orderDir,
    includeArchived: f.state === 'all' || f.state === 'archived',
    include: includeOf(permissions),
  };
}

/** The status filter runs on the loaded pages: the list filter language is not used by this page.
 * @param {Customer[]} nodes @param {Filters} f */
export function visibleRows(nodes, f) {
  if (f.state === 'all') return nodes;
  if (f.state === 'live') return nodes.filter((c) => c.status !== 'archived');
  return nodes.filter((c) => c.status === f.state);
}

/** @param {Customer['health_band'] | undefined} band @returns {'success' | 'warning' | 'danger' | 'neutral'} */
export const healthTone = (band) =>
  band === 'good'
    ? 'success'
    : band === 'watch'
      ? 'warning'
      : band === 'at_risk'
        ? 'danger'
        : 'neutral';

/** @param {any} data a getCustomer body: the envelope for staff, the bare customer otherwise @returns {Customer | undefined} */
export const customerOf = (data) => (data?.customer ?? data) || undefined;

/** @param {any} e a draqen error from the base query @param {(key: string, p?: Record<string, unknown>) => string} t @returns {string} */
export function errorText(t, e) {
  switch (e?.code) {
    case 'conflict':
    case 'version_conflict':
      return t('customers.error.conflict.body');
    case 'validation_failed':
      return t('customers.error.invalid.body');
    case 'entitlement_required':
      return t('customers.error.entitlement.body');
    default:
      return e?.status === 403
        ? t('customers.error.forbidden.body')
        : t('customers.error.generic.body');
  }
}

/** @typedef {{ name: string, website: string, status: string, tier: string }} Form */

/** @param {Form} f body of createCustomer */
export const createBody = (f) => ({
  name: f.name.trim(),
  status: /** @type {'prospect' | 'active' | 'churned'} */ (f.status),
  ...(f.website.trim() && { website_url: f.website.trim() }),
  ...(f.tier && { tier_id: f.tier }),
});

/** @param {Customer} c @param {Form} f body of updateCustomer */
export const patchBody = (c, f) => ({
  expected_version: c.version,
  name: f.name.trim(),
  website_url: f.website.trim() || null,
  tier_id: f.tier || null,
  ...(f.status !== c.status && {
    status: /** @type {'prospect' | 'active' | 'churned'} */ (f.status),
  }),
});
