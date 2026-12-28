// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../ui-kit/test/axe.js';
import { click, press } from '../../ui-kit/test/overlay.testkit.jsx';
import { ADMIN, NAV, apiError, builtin, custom, mountFields } from './fields.testkit.jsx';

// Slow runners: the first mount loads the lazy chunk and axe takes seconds, so waits and the test limit are generous.
vi.setConfig({ testTimeout: 30_000 });
const waitFor = (/** @type {() => unknown} */ fn) => vi.waitFor(fn, { timeout: 15_000 });

const TIER = custom('tier', 'Customer tier', 'select', {
  options: [
    { id: 'o1', key: 'gold', label_i18n: { en: 'Gold' }, sort_key: '1', archived_at: null },
  ],
});
const OLD = custom('old', 'Legacy reference', 'text', { archived: true });
const LIST = {
  nodes: [
    builtin('title', 'Title', 'text'),
    builtin('developer', 'Developer', 'user', 'role'),
    TIER,
    OLD,
  ],
  page_info: { end_cursor: null, has_next_page: false },
};
const MATRIX = {
  fields_epoch: 1,
  scope: { scope: 'workspace' },
  draft: { id: 'd1', version: 1, changed_cells: 2 },
  rows: [
    {
      field: 'title',
      name: 'Title',
      kind: 'builtin',
      type: 'text',
      archived: false,
      cells: {
        is_visible: { value: true, source: 'default' },
        required: { value: false, source: 'team' },
      },
    },
  ],
};
const base = {
  'GET /fields': LIST,
  'GET /me/navigation': NAV,
  'GET /field-configs': MATRIX,
  'GET /fields/id-tier': TIER,
  'GET /fields/id-tier/usage': {
    issues_with_value: { count: 120, estimated: false },
    references: [{ referrer_type: 'view', referrer_id: 'v1', name: 'Gold customers' }],
  },
};
const text = (/** @type {Element} */ e) => e.textContent ?? '';
const button = (/** @type {ParentNode} */ s, /** @type {RegExp} */ re) =>
  /** @type {HTMLElement} */ ([...s.querySelectorAll('button')].find((b) => re.test(text(b))));
const rowOf = (/** @type {ParentNode} */ s, /** @type {string} */ name) =>
  /** @type {HTMLElement} */ (
    [...s.querySelectorAll('tbody tr')].find((r) => text(r).includes(name))
  );
const names = (/** @type {ParentNode} */ s) =>
  [...s.querySelectorAll('tbody tr')].map((r) => text(r.querySelector('td') ?? r));
const typeInto = (/** @type {HTMLInputElement} */ el, /** @type {string} */ v) =>
  act(() => {
    const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')?.set;
    set?.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });

describe('AdminFieldsPage', () => {
  it('lists active fields, searches and filters on the client, and passes axe', async () => {
    const { host, calls } = await mountFields({ routes: base });
    await waitFor(() => expect(host.querySelectorAll('tbody tr').length).toBe(3));
    expect(calls.find((c) => c.path === '/fields')?.query).toMatchObject({
      include_archived: true,
    });
    expect(names(host)).toEqual(['Title', 'Developer', 'Customer tier']);
    expect(host.querySelector('h1')?.textContent).toBe('Fields');
    expect(await axeViolations(host)).toEqual([]);
    const search = /** @type {HTMLInputElement} */ (host.querySelector('input'));
    typeInto(search, 'tier');
    await waitFor(() => expect(names(host)).toEqual(['Customer tier']));
    typeInto(search, 'zzz');
    await waitFor(() => expect(host.textContent).toContain('No fields match'));
  });

  it('skeleton then error with Try again that loads the list', async () => {
    let fail = true;
    const routes = { ...base, 'GET /fields': () => (fail ? apiError(500, 'server_error') : LIST) };
    const { host } = await mountFields({ routes });
    await waitFor(() => expect(host.textContent).toContain('Could not load fields'));
    expect(host.querySelector('[role=alert]')).not.toBeNull();
    fail = false;
    click(button(host, /Try again/));
    await waitFor(() => expect(host.textContent).toContain('Customer tier'));
  });

  it('a 403 shows the forbidden screen and an empty catalogue depends on the permission', async () => {
    const denied = await mountFields({
      routes: { ...base, 'GET /fields': apiError(403, 'forbidden') },
    });
    await waitFor(() => expect(denied.host.textContent).toContain('You do not have access'));
    const empty = {
      ...base,
      'GET /fields': { nodes: [], page_info: { end_cursor: null, has_next_page: false } },
    };
    const ro = await mountFields({ routes: empty });
    await waitFor(() => expect(ro.host.textContent).toContain('No fields yet'));
    expect(ro.host.textContent).toContain('Ask an administrator');
    expect(button(ro.host, /New field/)).toBeUndefined();
    const rw = await mountFields({ routes: empty, permissions: ADMIN });
    await waitFor(() => expect(rw.host.textContent).toContain('Create the first custom field'));
    expect(button(rw.host, /New field/)).toBeTruthy();
  });

  it('opens the drawer with the keyboard, shows usage and keeps unmounted operations disabled', async () => {
    const { host, layer } = await mountFields({ routes: base, permissions: ADMIN });
    await waitFor(() => expect(rowOf(host, 'Customer tier')).toBeTruthy());
    const row = rowOf(host, 'Customer tier');
    act(() => row.focus());
    press('Enter', row);
    await waitFor(() => expect(layer.textContent).toContain('Gold customers'));
    expect(layer.textContent).toContain('120 issues have a value.');
    for (const name of ['Change type', 'Backfill', 'Change jobs']) {
      const b = [...layer.querySelectorAll('button')].find((x) => text(x).trim() === name);
      expect(b?.hasAttribute('disabled') || b?.getAttribute('aria-disabled') === 'true').toBe(true);
    }
    expect(button(layer, /^Edit$/)).toBeTruthy();
    expect(button(layer, /^Archive$/)).toBeTruthy();
  });

  it('hides edit, archive and usage without the permission, and a built-in field is read only', async () => {
    const ro = await mountFields({ routes: base });
    await waitFor(() => expect(rowOf(ro.host, 'Customer tier')).toBeTruthy());
    press('Enter', rowOf(ro.host, 'Customer tier'));
    await waitFor(() => expect(ro.layer.textContent).toContain('Change type'));
    expect(button(ro.layer, /^Edit$/)).toBeUndefined();
    expect(button(ro.layer, /^Archive$/)).toBeUndefined();
    expect(ro.layer.textContent).not.toContain('Gold customers');
    const rw = await mountFields({ routes: base, permissions: ADMIN });
    await waitFor(() => expect(rowOf(rw.host, 'Title')).toBeTruthy());
    press('Enter', rowOf(rw.host, 'Title'));
    await waitFor(() => expect(rw.layer.textContent).toContain('Built-in fields cannot be edited'));
    expect(button(rw.layer, /^Edit$/)).toBeUndefined();
  });

  it('create asks for a name before it sends and then posts with an Idempotency-Key', async () => {
    const made = custom('region', 'Region', 'text');
    const routes = { ...base, 'POST /fields': made };
    const { host, layer, calls } = await mountFields({ routes, permissions: ADMIN });
    await waitFor(() => expect(button(host, /New field/)).toBeTruthy());
    click(button(host, /New field/));
    await waitFor(() => expect(layer.textContent).toContain('Create field'));
    click(button(layer, /^Create field$/));
    await waitFor(() => expect(layer.textContent).toContain('Enter a name and a key'));
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
    const [name, key] = /** @type {HTMLInputElement[]} */ ([...layer.querySelectorAll('input')]);
    typeInto(name, 'Region');
    await waitFor(() => expect(key.value).toBe('region'));
    click(button(layer, /^Create field$/));
    await waitFor(() => expect(calls.some((c) => c.method === 'POST')).toBe(true));
    const post = calls.find((c) => c.method === 'POST');
    expect(post?.body).toMatchObject({ key: 'region', type: 'text', name_i18n: { en: 'Region' } });
    expect(post?.headers?.['Idempotency-Key']).toBeTruthy();
  });

  it('shows the server refusal of a duplicate key in the dialog', async () => {
    const routes = { ...base, 'POST /fields': apiError(409, 'duplicate') };
    const { host, layer } = await mountFields({ routes, permissions: ADMIN });
    await waitFor(() => expect(button(host, /New field/)).toBeTruthy());
    click(button(host, /New field/));
    await waitFor(() => expect(layer.querySelector('input')).not.toBeNull());
    typeInto(/** @type {HTMLInputElement} */ (layer.querySelector('input')), 'Tier');
    click(button(layer, /^Create field$/));
    await waitFor(() =>
      expect(layer.textContent).toContain('A field with this key already exists.'),
    );
  });

  it('edits a field with its current version', async () => {
    const routes = { ...base, 'PATCH /fields/id-tier': { ...TIER, version: 2 } };
    const { host, layer, calls } = await mountFields({ routes, permissions: ADMIN });
    await waitFor(() => expect(rowOf(host, 'Customer tier')).toBeTruthy());
    press('Enter', rowOf(host, 'Customer tier'));
    await waitFor(() => expect(button(layer, /^Edit$/)).toBeTruthy());
    click(button(layer, /^Edit$/));
    await waitFor(() => expect(layer.textContent).toContain('Edit field'));
    const dialog = /** @type {HTMLElement} */ ([...layer.querySelectorAll('[role=dialog]')].at(-1));
    typeInto(/** @type {HTMLInputElement} */ (dialog.querySelector('input')), 'Tier');
    click(button(dialog, /^Save$/));
    await waitFor(() => expect(calls.some((c) => c.method === 'PATCH')).toBe(true));
    expect(calls.find((c) => c.method === 'PATCH')?.body).toMatchObject({
      expected_version: 1,
      name_i18n: { en: 'Tier' },
    });
  });

  it('archives after confirmation and reloads, and explains a refusal', async () => {
    let gone = false;
    let refuse = true;
    const routes = {
      ...base,
      'GET /fields': () => (gone ? { ...LIST, nodes: LIST.nodes.filter((n) => n !== TIER) } : LIST),
      'POST /fields/id-tier/archive': () =>
        refuse ? apiError(409, 'conflict') : ((gone = true), { ...TIER, archived: true }),
    };
    const { host, layer, calls } = await mountFields({ routes, permissions: ADMIN });
    await waitFor(() => expect(rowOf(host, 'Customer tier')).toBeTruthy());
    press('Enter', rowOf(host, 'Customer tier'));
    await waitFor(() => expect(button(layer, /^Archive$/)).toBeTruthy());
    click(button(layer, /^Archive$/));
    await waitFor(() => expect(layer.textContent).toContain('Archive this field?'));
    click(button(layer, /Archive field/));
    await waitFor(() => expect(layer.textContent).toContain('changed in the meantime'));
    refuse = false;
    click(button(layer, /Archive field/));
    await waitFor(() => expect(rowOf(host, 'Customer tier')).toBeUndefined());
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(2);
  });

  it('shows the configuration matrix with its sources and discards the draft', async () => {
    let discarded = false;
    const routes = {
      ...base,
      'GET /field-configs': () => (discarded ? { ...MATRIX, draft: null } : MATRIX),
      'DELETE /field-configs/draft': () => ((discarded = true), null),
    };
    const { host, layer, calls } = await mountFields({ routes, permissions: ADMIN });
    const tab = /** @type {HTMLElement} */ (
      [...host.querySelectorAll('[role=tab]')].find((x) => text(x).includes('Configuration matrix'))
    );
    click(tab);
    await waitFor(() => expect(host.textContent).toContain('Draft in progress'));
    expect(host.textContent).toContain('2 changed cells');
    expect(host.textContent).toContain('Team');
    click(button(host, /Discard draft/));
    await waitFor(() => expect(layer.textContent).toContain('Discard the draft?'));
    click(button(layer, /^Discard draft$/));
    await waitFor(() => expect(host.textContent).not.toContain('Draft in progress'));
    expect(calls.filter((c) => c.method === 'DELETE')).toHaveLength(1);
  });

  it('hides the matrix tab without field.config.read and shows a matrix error with a retry', async () => {
    const ro = await mountFields({ routes: base });
    await waitFor(() => expect(ro.host.querySelectorAll('tbody tr').length).toBe(3));
    expect([...ro.host.querySelectorAll('[role=tab]')].map(text)).toEqual(['Catalogue']);
    const routes = { ...base, 'GET /field-configs': apiError(500, 'server_error') };
    const { host } = await mountFields({
      routes,
      permissions: ['field.definition.read', 'field.config.read'],
    });
    await waitFor(() => expect(host.querySelectorAll('[role=tab]').length).toBe(2));
    click(/** @type {HTMLElement} */ (host.querySelectorAll('[role=tab]')[1]));
    await waitFor(() => expect(host.textContent).toContain('Could not load the configuration'));
  });
});
