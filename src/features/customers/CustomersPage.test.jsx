// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../ui-kit/test/axe.js';
import { click, press } from '../../ui-kit/test/overlay.testkit.jsx';
import { PAGE_END, apiError, customer, mountCustomers, settle } from './customers.testkit.jsx';

const ACME = customer('c1', 'Acme Corp', 'active', {
  health_band: 'at_risk',
  health_score: 38,
  tier: { id: 't1', key: 'std', name: 'Standard', sort_key: 'a', version: 1 },
  arr_base: { cents: 1200000, currency: 'USD' },
  contract_end: '2027-01-15',
});
const LIST = {
  nodes: [ACME, customer('c2', 'Globex', 'prospect'), customer('c3', 'Legacy Ltd', 'archived')],
  page_info: { ...PAGE_END, total_count: 3 },
};
const base = { 'GET /customers': LIST, 'GET /customer-tiers': { nodes: [] } };
const detail = {
  ...base,
  'GET /customers/c1': { customer: ACME, success: true },
  'GET /customers/c1/summary': {
    open_issue_count: 5,
    breached_open_count: 1,
    open_requests: 3,
    closed_30d: 7,
  },
  'GET /customers/c1/contacts': {
    nodes: [
      {
        id: 'p1',
        customer_id: 'c1',
        email: 'ada@acme.example.test',
        name: 'Ada',
        status: 'active',
        source: 'manual',
        version: 1,
      },
    ],
    page_info: PAGE_END,
  },
  'GET /customers/c1/domains': {
    nodes: [
      {
        id: 'd1',
        domain: 'acme.example.test',
        create_contacts_from_email: false,
        verified_at: '2026-11-01T00:00:00Z',
      },
    ],
  },
  'GET /customers/c1/notes': { nodes: [], page_info: PAGE_END },
};
const EDIT = ['customer.read', 'customer.create', 'customer.edit'];
const text = (/** @type {Element} */ e) => e.textContent ?? '';
const button = (/** @type {ParentNode} */ s, /** @type {RegExp} */ re) =>
  /** @type {HTMLElement} */ ([...s.querySelectorAll('button')].find((b) => re.test(text(b))));
const rowOf = (/** @type {ParentNode} */ s, /** @type {string} */ name) =>
  /** @type {HTMLElement} */ (
    [...s.querySelectorAll('tbody tr')].find((r) => text(r).includes(name))
  );
const type = (/** @type {HTMLInputElement} */ input, /** @type {string} */ v) => {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  act(() => {
    set?.call(input, v);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
};

describe('CustomersPage', () => {
  it('lists the customers without the archived ones, asks the API and has no axe violations', async () => {
    const { host, calls } = await mountCustomers({ routes: base });
    await vi.waitFor(() => expect(host.querySelectorAll('tbody tr')).toHaveLength(2));
    expect(calls.find((c) => c.path === '/customers')?.query).toMatchObject({
      first: 50,
      count: true,
      order_by: 'name',
      order_dir: 'asc',
      include: 'tier',
    });
    expect(host.textContent).toContain('Acme Corp');
    expect(host.textContent).not.toContain('Legacy Ltd');
    expect(host.textContent).not.toContain('ARR');
    expect(host.textContent).toContain('3 customers');
    expect(host.querySelector('[data-tour-id="customers.list.table"]')).not.toBeNull();
    expect(host.querySelector('[data-tour-id="customers.list.filters"]')).not.toBeNull();
    expect(host.textContent).toContain('Not available yet');
    expect(await axeViolations(host)).toEqual([]);
  });

  it('shows ARR only with the financial permission', async () => {
    const { host } = await mountCustomers({
      routes: base,
      permissions: ['customer.read', 'customer.financial.read'],
    });
    await vi.waitFor(() => expect(host.textContent).toContain('$12,000.00'));
  });

  it('searches on the server after a pause and shows the filtered empty state', async () => {
    const empty = { nodes: [], page_info: PAGE_END };
    const { host, calls } = await mountCustomers({
      routes: { ...base, 'GET /customers': (/** @type {any} */ o) => (o.query?.q ? empty : LIST) },
    });
    await vi.waitFor(() => expect(host.querySelectorAll('tbody tr')).toHaveLength(2));
    type(/** @type {HTMLInputElement} */ (host.querySelector('input')), 'zzz');
    await vi.waitFor(() => expect(host.textContent).toContain('No customers match'));
    expect(calls.some((c) => c.query?.q === 'zzz')).toBe(true);
  });

  it('empty state depends on the permission to create', async () => {
    const empty = { ...base, 'GET /customers': { nodes: [], page_info: PAGE_END } };
    const ro = await mountCustomers({ routes: empty });
    await vi.waitFor(() => expect(ro.host.textContent).toContain('No customers yet'));
    expect(ro.host.textContent).toContain('Ask a customer manager');
    expect(button(ro.host, /New customer/)).toBeUndefined();
    const rw = await mountCustomers({ routes: empty, permissions: EDIT });
    await vi.waitFor(() => expect(rw.host.textContent).toContain('Create the first customer'));
    expect(button(rw.host, /New customer/)).toBeTruthy();
  });

  it('an error shows Try again and a retry loads the list; a 403 shows the forbidden screen', async () => {
    let fail = true;
    const { host } = await mountCustomers({
      routes: { ...base, 'GET /customers': () => (fail ? apiError(500, 'server_error') : LIST) },
    });
    await vi.waitFor(() => expect(host.textContent).toContain('Could not load customers'));
    fail = false;
    click(button(host, /Try again/));
    await vi.waitFor(() => expect(host.textContent).toContain('Acme Corp'));
    const denied = await mountCustomers({
      routes: { ...base, 'GET /customers': apiError(403, 'forbidden') },
    });
    await vi.waitFor(() => expect(denied.host.textContent).toContain('You do not have access'));
  });

  it('loads the next page with the keyset cursor and appends it', async () => {
    const first = {
      nodes: [ACME],
      page_info: { end_cursor: 'cur1', has_next_page: true, total_count: 2 },
    };
    const second = { nodes: [customer('c2', 'Globex', 'active')], page_info: PAGE_END };
    const { host, calls } = await mountCustomers({
      routes: {
        ...base,
        'GET /customers': (/** @type {any} */ o) => (o.query?.after ? second : first),
      },
    });
    await vi.waitFor(() => expect(button(host, /Load more/)).toBeTruthy());
    click(button(host, /Load more/));
    await vi.waitFor(() => expect(host.querySelectorAll('tbody tr')).toHaveLength(2));
    expect(calls.find((c) => c.query?.after)?.query).toMatchObject({ after: 'cur1' });
    expect(button(host, /Load more/)).toBeUndefined();
  });

  it('opens the detail with the keyboard and reads contacts, domains and notes; unmounted operations stay disabled', async () => {
    const { host, layer } = await mountCustomers({ routes: detail, permissions: EDIT });
    await vi.waitFor(() => expect(rowOf(host, 'Acme Corp')).toBeTruthy());
    const row = rowOf(host, 'Acme Corp');
    act(() => row.focus());
    press('Enter', row);
    await vi.waitFor(() => expect(layer.textContent).toContain('ada@acme.example.test'));
    expect(layer.textContent).toContain('Jan 15, 2027');
    expect(layer.textContent).toContain('Closed (30 days)');
    for (const name of ['Merge', 'Import', 'Explain health', 'Manage tiers']) {
      const b = [...layer.querySelectorAll('button')].find((x) => text(x).trim() === name);
      expect(b?.hasAttribute('disabled') || b?.getAttribute('aria-disabled') === 'true').toBe(true);
    }
    click([...layer.querySelectorAll('[role="tab"]')].find((x) => text(x) === 'Domains') ?? layer);
    await vi.waitFor(() => expect(layer.textContent).toContain('acme.example.test'));
    expect(button(layer, /^Edit$/)).toBeTruthy();
    expect(layer.querySelector('[data-tour-id="customers.detail.actions"]')).not.toBeNull();
  });

  it('a read-only member has no create, edit or archive', async () => {
    const { host, layer } = await mountCustomers({ routes: detail });
    await vi.waitFor(() => expect(rowOf(host, 'Acme Corp')).toBeTruthy());
    press('Enter', rowOf(host, 'Acme Corp'));
    await vi.waitFor(() => expect(layer.textContent).toContain('ada@acme.example.test'));
    expect(button(layer, /^Edit$/)).toBeUndefined();
    expect(button(layer, /^Archive$/)).toBeUndefined();
    expect(button(host, /New customer/)).toBeUndefined();
  });

  it('create asks for a name before it sends and then posts with an Idempotency-Key', async () => {
    const routes = {
      ...base,
      'POST /customers': { customer: customer('c9', 'Next', 'active'), success: true },
    };
    const { host, layer, calls } = await mountCustomers({ routes, permissions: EDIT });
    await vi.waitFor(() => expect(button(host, /New customer/)).toBeTruthy());
    click(button(host, /New customer/));
    await vi.waitFor(() => expect(layer.textContent).toContain('Create customer'));
    click(button(layer, /^Create customer$/));
    await settle();
    expect(layer.textContent).toContain('Enter a name for the customer.');
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
    type(/** @type {HTMLInputElement} */ (layer.querySelector('input')), 'Next');
    click(button(layer, /^Create customer$/));
    await vi.waitFor(() => expect(calls.some((c) => c.method === 'POST')).toBe(true));
    const post = calls.find((c) => c.method === 'POST');
    expect(post?.body).toMatchObject({ name: 'Next', status: 'active' });
    expect(post?.headers?.['Idempotency-Key']).toBeTruthy();
  });

  it('after a 409 the edit refetches the customer and retries with the fresh expected_version and a new key', async () => {
    let current = 1;
    const routes = {
      ...detail,
      'GET /customers/c1': () => ({ customer: { ...ACME, version: current }, success: true }),
      'PATCH /customers/c1': (/** @type {any} */ o) =>
        o.body.expected_version === current
          ? { customer: { ...ACME, version: current + 1 }, success: true }
          : apiError(409, 'conflict'),
    };
    const { host, layer, calls } = await mountCustomers({ routes, permissions: EDIT });
    await vi.waitFor(() => expect(rowOf(host, 'Acme Corp')).toBeTruthy());
    press('Enter', rowOf(host, 'Acme Corp'));
    await vi.waitFor(() => expect(button(layer, /^Edit$/)).toBeTruthy());
    click(button(layer, /^Edit$/));
    await vi.waitFor(() => expect(layer.textContent).toContain('Save changes'));
    current = 2;
    click(button(layer, /Save changes/));
    await vi.waitFor(() => expect(layer.textContent).toContain('latest version is loaded'));
    await vi.waitFor(() =>
      expect(
        calls.filter((c) => c.method === 'GET' && c.path === '/customers/c1').length,
      ).toBeGreaterThan(1),
    );
    await vi.waitFor(() =>
      expect(button(layer, /Save changes/).getAttribute('aria-busy')).toBeNull(),
    );
    click(button(layer, /Save changes/));
    await vi.waitFor(() => expect(calls.filter((c) => c.method === 'PATCH')).toHaveLength(2));
    const patches = calls.filter((c) => c.method === 'PATCH');
    expect(patches[0].body.expected_version).toBe(1);
    expect(patches[1].body.expected_version).toBe(2);
    expect(patches[1].headers['Idempotency-Key']).not.toBe(patches[0].headers['Idempotency-Key']);
  });

  it('opening the drawer asks only for the active tab, gates include like the list, and fetches a tab on first use', async () => {
    const { host, layer, calls } = await mountCustomers({ routes: detail, permissions: EDIT });
    await vi.waitFor(() => expect(rowOf(host, 'Acme Corp')).toBeTruthy());
    press('Enter', rowOf(host, 'Acme Corp'));
    await vi.waitFor(() => expect(layer.textContent).toContain('ada@acme.example.test'));
    const paths = calls.map((c) => c.path);
    expect(paths).toContain('/customers/c1/contacts');
    expect(paths).not.toContain('/customers/c1/domains');
    expect(paths).not.toContain('/customers/c1/notes');
    expect(calls.find((c) => c.path === '/customers/c1')?.query?.include).toBe('tier');
    click([...layer.querySelectorAll('[role="tab"]')].find((x) => text(x) === 'Notes') ?? layer);
    await vi.waitFor(() => expect(calls.map((c) => c.path)).toContain('/customers/c1/notes'));
  });

  it('archives after confirmation and reloads', async () => {
    let archived = false;
    const routes = {
      ...detail,
      'GET /customers': () => (archived ? { nodes: [LIST.nodes[1]], page_info: PAGE_END } : LIST),
      'POST /customers/c1/archive': () => (
        (archived = true), { customer: { ...ACME, status: 'archived' }, success: true }
      ),
    };
    const { host, layer, calls } = await mountCustomers({ routes, permissions: EDIT });
    await vi.waitFor(() => expect(rowOf(host, 'Acme Corp')).toBeTruthy());
    press('Enter', rowOf(host, 'Acme Corp'));
    await vi.waitFor(() => expect(button(layer, /^Archive$/)).toBeTruthy());
    click(button(layer, /^Archive$/));
    await vi.waitFor(() => expect(layer.textContent).toContain('Archive this customer?'));
    click(button(layer, /Archive customer/));
    await vi.waitFor(() => expect(host.querySelectorAll('tbody tr')).toHaveLength(1));
    const post = calls.find((c) => c.method === 'POST');
    expect(post?.headers?.['Idempotency-Key']).toBeTruthy();
  });

  it('formats the contract end as a date-only value without shifting the day', async () => {
    const { host, layer } = await mountCustomers({ routes: detail });
    await vi.waitFor(() => expect(rowOf(host, 'Acme Corp')).toBeTruthy());
    press('Enter', rowOf(host, 'Acme Corp'));
    await vi.waitFor(() => expect(layer.textContent).toContain('Jan 15, 2027'));
  });
});
