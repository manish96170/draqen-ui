// What the customer layout shows and searches (F26 9.8.4): three destinations, and the command menu limited to them.
export const CUSTOMER_TABS = /** @type {const} */ ([
  { id: 'my_tickets', to: '/portal/tickets', labelKey: 'shell.customer.nav.my_tickets.label' },
  { id: 'new_ticket', to: '/portal/new', labelKey: 'shell.customer.nav.new_ticket.label' },
  { id: 'knowledge_base', to: '/portal/kb', labelKey: 'shell.customer.nav.knowledge_base.label' },
]);

/** Entity commands a customer may see; every other `kind: 'entity'` command is hidden. */
export const CUSTOMER_ENTITY_TYPES = Object.freeze(['ticket', 'kb']);

/** The tab of a path (`/portal/tickets/123` belongs to My tickets), or '' for any other page. @param {string} path */
export const tabOfPath = (path) =>
  CUSTOMER_TABS.find((tab) => path === tab.to || path.startsWith(`${tab.to}/`))?.id ?? '';

/** @param {import('@/platform/command/registry.js').Command} c */
const visible = (c) =>
  c.kind !== 'entity' ||
  CUSTOMER_ENTITY_TYPES.includes(/** @type {string} */ (/** @type {any} */ (c).entityType));

/** @param {import('@/platform/command/registry.js').CommandSource} source @returns {import('@/platform/command/registry.js').CommandSource} */
const limitSource = (source) => ({
  ...source,
  items: (query, ctx) => {
    const out = source.items(query, ctx);
    return Array.isArray(out)
      ? out.filter(visible)
      : Promise.resolve(out).then((l) => l.filter(visible));
  },
});

/** A view of the registry for the customer's command menu: same sources, entity commands limited to tickets and KB.
 * @param {import('@/platform/command/registry.js').CommandRegistry} registry @returns {import('@/platform/command/registry.js').CommandRegistry} */
export const limitedRegistry = (registry) => ({
  ...registry,
  sources: () => registry.sources().map(limitSource),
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
