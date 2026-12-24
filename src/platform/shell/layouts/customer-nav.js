// What the customer layout shows and searches (F26 9.8.4): three destinations, and the command menu limited to them.
export const CUSTOMER_TABS = /** @type {const} */ ([
  { id: 'my_tickets', to: '/portal/tickets', labelKey: 'shell.customer.nav.my_tickets.label' },
  { id: 'new_ticket', to: '/portal/new', labelKey: 'shell.customer.nav.new_ticket.label' },
  { id: 'knowledge_base', to: '/portal/kb', labelKey: 'shell.customer.nav.knowledge_base.label' },
]);

/** Entity types a customer may search. */
export const CUSTOMER_ENTITY_TYPES = Object.freeze(['ticket', 'kb']);

/** The tab of a path (`/portal/tickets/123` belongs to My tickets), or '' for any other page. @param {string} path */
export const tabOfPath = (path) =>
  CUSTOMER_TABS.find((tab) => path === tab.to || path.startsWith(`${tab.to}/`))?.id ?? '';

/** Commands a customer keeps besides tickets and KB entities: their own destinations, Log out, shortcut help. */
export const CUSTOMER_ACTION_IDS = Object.freeze(['session.logout', 'app.shortcut_help']);

/** Allow-list: staff navigation, admin actions, preferences and every other entity type are dropped.
 * @param {import('@/platform/command/registry.js').Command} c */
export const allowedForCustomer = (c) =>
  c.id.startsWith('customer.') ||
  CUSTOMER_ACTION_IDS.includes(c.id) ||
  (c.kind === 'entity' &&
    CUSTOMER_ENTITY_TYPES.includes(/** @type {string} */ (/** @type {any} */ (c).entityType)));

/** @param {import('@/platform/command/registry.js').CommandSource} source @returns {import('@/platform/command/registry.js').CommandSource} */
const limitSource = (source) => ({
  ...source,
  items: (query, ctx) => {
    const out = source.items(query, ctx);
    const keep = (/** @type {import('@/platform/command/registry.js').Command[]} */ l) =>
      l.filter(allowedForCustomer);
    return Array.isArray(out) ? keep(out) : Promise.resolve(out).then(keep);
  },
});

/** A view of the registry for the customer's command menu: the same sources through the allow-list, and no
 * contextual commands (the context API is a staff mechanism: issue and selection actions).
 * @param {import('@/platform/command/registry.js').CommandRegistry} registry @returns {import('@/platform/command/registry.js').CommandRegistry} */
export const limitedRegistry = (registry) => ({
  ...registry,
  sources: () => registry.sources().map(limitSource),
  contexts: () => [],
});

/** @param {(key: string) => string} t @param {(to: string) => unknown} go @returns {import('@/platform/command/registry.js').CommandSource} */
export const customerSource = (t, go) => ({
  id: 'customer-nav',
  priority: 100,
  items: () =>
    CUSTOMER_TABS.map((tab) => ({
      id: `customer.${tab.id}`,
      // i18n-key: shell.customer.nav.my_tickets.label, shell.customer.nav.new_ticket.label, shell.customer.nav.knowledge_base.label
      title: t(tab.labelKey),
      section: t('shell.customer.command.section'),
      kind: /** @type {const} */ ('nav'),
      perform: () => void go(tab.to),
    })),
});
