// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../ui-kit/test/axe.js';
import { click } from '../../ui-kit/test/overlay.testkit.jsx';
import {
  DRAFT,
  EDITOR,
  NAV,
  WF_ID,
  apiError,
  mountWorkflows,
  workflow,
} from './workflows.testkit.jsx';

// Slow runners: the first mount loads the lazy chunk and axe takes seconds, so waits and the test limit are generous.
vi.setConfig({ testTimeout: 30_000 });
const waitFor = (/** @type {() => unknown} */ fn) => vi.waitFor(fn, { timeout: 15_000 });

const PATH = `/admin/workflows?workflow=${WF_ID}`;
const base = {
  [`GET /workflows/${WF_ID}`]: workflow(),
  'GET /me/navigation': NAV,
  'GET /gate-types': {
    nodes: [
      {
        key: 'comment_required',
        applicable_on: ['transition'],
        schema_version: 1,
        params_schema: {},
        available: true,
      },
    ],
  },
};
const text = (/** @type {Element} */ e) => e.textContent ?? '';
const button = (/** @type {ParentNode} */ s, /** @type {RegExp} */ re) =>
  /** @type {HTMLElement} */ (
    [...s.querySelectorAll('button')].find(
      (b) => re.test(text(b)) || re.test(b.getAttribute('aria-label') ?? ''),
    )
  );
const tab = (/** @type {ParentNode} */ s, /** @type {string} */ name) =>
  /** @type {HTMLElement} */ (
    [...s.querySelectorAll('[role=tab]')].find((x) => text(x).includes(name))
  );
const rowOf = (/** @type {ParentNode} */ s, /** @type {string} */ name) =>
  /** @type {HTMLElement} */ (
    [...s.querySelectorAll('tbody tr')].find((r) => text(r).includes(name))
  );
const typeInto = (/** @type {HTMLInputElement} */ el, /** @type {string} */ v) =>
  act(() => {
    const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')?.set;
    set?.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
const open = (
  /** @type {Record<string, any>} */ routes,
  permissions = ['workflow.read'],
  path = PATH,
) => mountWorkflows({ routes, permissions, path });

describe('AdminWorkflowsPage', () => {
  it('shows an empty state with disabled unmounted operations when no workflow is open', async () => {
    const { host, calls } = await open(base, ['workflow.read'], '/admin/workflows');
    await waitFor(() => expect(host.textContent).toContain('Open a workflow'));
    expect(calls).toHaveLength(0);
    for (const name of ['Workflow list', 'New workflow', 'Version history', 'Delete status']) {
      const b = button(host, new RegExp(name));
      expect(b?.hasAttribute('disabled') || b?.getAttribute('aria-disabled') === 'true').toBe(true);
    }
    expect(button(host, /^Open$/)?.hasAttribute('disabled')).toBe(true);
  });

  it('opens a workflow by id and lists its statuses in category order, and passes axe', async () => {
    const { host, calls } = await open(base);
    await waitFor(() => expect(rowOf(host, 'Todo')).toBeTruthy());
    expect(calls.find((c) => c.path === `/workflows/${WF_ID}`)?.query).toMatchObject({
      include: 'draft',
    });
    const names = [...host.querySelectorAll('tbody tr')].map((r) =>
      text(r.querySelector('td') ?? r),
    );
    expect(names).toEqual(['Todo', 'Doing', 'Done']);
    expect(host.textContent).toContain('Resolved');
    expect(host.textContent).toContain('41 issues');
    expect(host.querySelector('h1')?.textContent).toBe('Workflows');
    expect(await axeViolations(host)).toEqual([]);
  });

  it('typing an id and pressing Open loads that workflow', async () => {
    const { host, calls } = await open(base, ['workflow.read'], '/admin/workflows');
    await waitFor(() => expect(host.querySelector('input')).not.toBeNull());
    typeInto(/** @type {HTMLInputElement} */ (host.querySelector('input')), 'nope');
    expect(button(host, /^Open$/)?.hasAttribute('disabled')).toBe(true);
    typeInto(/** @type {HTMLInputElement} */ (host.querySelector('input')), WF_ID);
    click(button(host, /^Open$/));
    await waitFor(() => expect(rowOf(host, 'Todo')).toBeTruthy());
    expect(calls.some((c) => c.path === `/workflows/${WF_ID}`)).toBe(true);
  });

  it('skeleton, error with Try again, 403 and 404', async () => {
    let fail = true;
    const routes = {
      ...base,
      [`GET /workflows/${WF_ID}`]: () => (fail ? apiError(500, 'server_error') : workflow()),
    };
    const { host } = await open(routes);
    await waitFor(() => expect(host.textContent).toContain('Could not load the workflow'));
    fail = false;
    click(button(host, /Try again/));
    await waitFor(() => expect(rowOf(host, 'Todo')).toBeTruthy());
    const denied = await open({ ...base, [`GET /workflows/${WF_ID}`]: apiError(403, 'forbidden') });
    await waitFor(() => expect(denied.host.textContent).toContain('You do not have access'));
    const gone = await open({ ...base, [`GET /workflows/${WF_ID}`]: apiError(404, 'not_found') });
    await waitFor(() => expect(gone.host.textContent).toContain('Workflow not found'));
  });

  it('reads transitions with their gates and access, and keeps the switch read only without the atoms', async () => {
    const { host } = await open(base);
    await waitFor(() => expect(tab(host, 'Transitions')).toBeTruthy());
    click(tab(host, 'Transitions'));
    await waitFor(() => expect(host.textContent).toContain('Todo \u2192 Doing'));
    expect(host.textContent).toContain('comment_required');
    expect(host.textContent).toContain('Restricted');
    const sw = /** @type {HTMLInputElement} */ (host.querySelector('tbody input[type=checkbox]'));
    expect(sw.disabled).toBe(true);
  });

  it('a transition switch patches the draft with expected_draft_version and an Idempotency-Key', async () => {
    const routes = {
      ...base,
      [`GET /workflows/${WF_ID}`]: workflow({ draft: DRAFT }),
      [`PATCH /workflows/${WF_ID}`]: { draft: DRAFT, published: false },
    };
    const { host, calls } = await open(routes, EDITOR);
    await waitFor(() => expect(tab(host, 'Transitions')).toBeTruthy());
    expect(host.textContent).toContain('Draft in progress');
    click(tab(host, 'Transitions'));
    await waitFor(() => expect(host.querySelector('tbody input[type=checkbox]')).not.toBeNull());
    click(/** @type {HTMLElement} */ (host.querySelector('tbody input[type=checkbox]')));
    await waitFor(() => expect(calls.some((c) => c.method === 'PATCH')).toBe(true));
    const patch = calls.find((c) => c.method === 'PATCH');
    expect(patch?.body).toMatchObject({
      expected_draft_version: 4,
      ops: [{ op: 'transition.upsert', args: { id: 't1', is_enabled: false } }],
    });
    expect(patch?.headers?.['Idempotency-Key']).toBeTruthy();
  });

  it('edits a status with the keyboard and sends name and SLA pause ops', async () => {
    const routes = { ...base, [`PATCH /workflows/${WF_ID}`]: { draft: DRAFT, published: false } };
    const { host, layer, calls } = await open(routes, EDITOR);
    await waitFor(() => expect(button(host, /Edit: Doing/)).toBeTruthy());
    click(button(host, /Edit: Doing/));
    await waitFor(() => expect(layer.textContent).toContain('Edit status'));
    const dialog = /** @type {HTMLElement} */ ([...layer.querySelectorAll('[role=dialog]')].at(-1));
    typeInto(/** @type {HTMLInputElement} */ (dialog.querySelector('input')), 'In progress');
    click(/** @type {HTMLElement} */ (dialog.querySelector('input[type=checkbox]')));
    click(button(dialog, /Save to draft/));
    await waitFor(() => expect(calls.some((c) => c.method === 'PATCH')).toBe(true));
    const { body, headers } = /** @type {any} */ (calls.find((c) => c.method === 'PATCH'));
    expect(body.expected_draft_version).toBeUndefined();
    expect(body.ops).toMatchObject([
      { op: 'status.update', args: { id: 's2', name_i18n: { en: 'In progress' } } },
      { op: 'status.set_sla_pause', args: { id: 's2', enabled: true } },
    ]);
    expect(headers['Idempotency-Key']).toBeTruthy();
  });

  it('shows the conflict of a stale draft and offers to retry with the same key', async () => {
    let n = 0;
    const routes = {
      ...base,
      [`GET /workflows/${WF_ID}`]: workflow({ draft: DRAFT }),
      [`PATCH /workflows/${WF_ID}`]: () =>
        n++ === 0 ? apiError(409, 'version_conflict') : { draft: DRAFT, published: false },
    };
    const { host, layer, calls } = await open(routes, EDITOR);
    await waitFor(() => expect(button(host, /Edit: Doing/)).toBeTruthy());
    click(button(host, /Edit: Doing/));
    await waitFor(() => expect(layer.querySelector('[role=dialog] input')).not.toBeNull());
    click(button(layer, /Save to draft/));
    await waitFor(() => expect(layer.textContent).toContain('changed in the meantime'));
    click(button(layer, /Save to draft/));
    await waitFor(() => expect(calls.filter((c) => c.method === 'PATCH')).toHaveLength(2));
    const keys = calls.filter((c) => c.method === 'PATCH').map((c) => c.headers['Idempotency-Key']);
    expect(keys[0]).toBe(keys[1]);
  });

  it('hides edit, publish and archive without the permissions', async () => {
    const { host } = await open({
      ...base,
      [`GET /workflows/${WF_ID}`]: workflow({ draft: DRAFT }),
    });
    await waitFor(() => expect(rowOf(host, 'Todo')).toBeTruthy());
    expect(button(host, /^Publish$/)).toBeUndefined();
    expect(button(host, /^Archive$/)).toBeUndefined();
    expect(button(host, /Discard draft/)).toBeUndefined();
    expect(button(host, /Edit: Todo/)).toBeUndefined();
  });

  it('discards the draft after confirmation', async () => {
    let draft = true;
    const routes = {
      ...base,
      [`GET /workflows/${WF_ID}`]: () => workflow(draft ? { draft: DRAFT } : {}),
      [`DELETE /workflows/${WF_ID}/draft`]: () => ((draft = false), null),
    };
    const { host, layer, calls } = await open(routes, EDITOR);
    await waitFor(() => expect(button(host, /Discard draft/)).toBeTruthy());
    click(button(host, /Discard draft/));
    await waitFor(() => expect(layer.textContent).toContain('Discard the draft?'));
    click(button(layer, /^Discard draft$/));
    await waitFor(() => expect(host.textContent).not.toContain('Draft in progress'));
    expect(calls.filter((c) => c.method === 'DELETE')).toHaveLength(1);
  });

  it('publishes with expected_draft_version and archives with an Idempotency-Key', async () => {
    const routes = {
      ...base,
      [`GET /workflows/${WF_ID}`]: workflow({ draft: DRAFT }),
      [`POST /workflows/${WF_ID}/publish`]: { version: 3, published_version_id: 'v' },
      [`POST /workflows/${WF_ID}/archive`]: workflow({ archived_at: 'x' }),
    };
    const { host, layer, calls } = await open(routes, EDITOR);
    await waitFor(() => expect(button(host, /^Publish$/)).toBeTruthy());
    click(button(host, /^Publish$/));
    await waitFor(() => expect(layer.textContent).toContain('Publish the draft?'));
    click(button(layer, /^Publish$/));
    await waitFor(() => expect(calls.some((c) => c.path.endsWith('/publish'))).toBe(true));
    const pub = calls.find((c) => c.path.endsWith('/publish'));
    expect(pub?.body).toEqual({ expected_draft_version: 4 });
    expect(pub?.headers?.['Idempotency-Key']).toBeTruthy();
    await waitFor(() => expect(layer.querySelector('[role=alertdialog]')).toBeNull());
    click(button(host, /^Archive$/));
    await waitFor(() => expect(layer.textContent).toContain('Archive this workflow?'));
    click(button(layer, /Archive workflow/));
    await waitFor(() => expect(calls.some((c) => c.path.endsWith('/archive'))).toBe(true));
  });

  it('validates the draft and lists the findings', async () => {
    const routes = {
      ...base,
      [`GET /workflows/${WF_ID}`]: workflow({ draft: DRAFT }),
      [`POST /workflows/${WF_ID}/validate`]: {
        v: 1,
        ok: false,
        errors: [{ code: 'workflow.no_start', path: '/statuses' }],
        warnings: [],
      },
    };
    const { host } = await open(routes, EDITOR);
    await waitFor(() => expect(button(host, /^Validate$/)).toBeTruthy());
    click(button(host, /^Validate$/));
    await waitFor(() => expect(host.textContent).toContain('workflow.no_start'));
    expect(host.textContent).toContain('The draft has problems');
  });

  it('the gates tab lists the gate types and visibility reads and writes per team', async () => {
    let hidden = [{ subject_type: 'member_type', member_type: 'customer' }];
    const routes = {
      ...base,
      'GET /statuses/s1/visibility': () => ({ team_id: 'team-1', hidden_for: [] }),
      'GET /statuses/s2/visibility': () => ({ team_id: 'team-1', hidden_for: hidden }),
      'GET /statuses/s3/visibility': () => ({ team_id: 'team-1', hidden_for: [] }),
      'PUT /statuses/s2/visibility': (/** @type {any} */ o) => (
        (hidden = o.body.hidden_for), o.body
      ),
    };
    const { host, calls } = await open(routes, EDITOR);
    await waitFor(() => expect(tab(host, 'Gates')).toBeTruthy());
    click(tab(host, 'Gates'));
    await waitFor(() => expect(host.textContent).toContain('comment_required'));
    click(tab(host, 'Visibility'));
    await waitFor(() => expect(host.querySelectorAll('li input[type=checkbox]').length).toBe(6));
    expect(calls.find((c) => c.path === '/statuses/s2/visibility')?.query).toMatchObject({
      team_id: 'team-1',
    });
    const sw = /** @type {HTMLInputElement} */ (
      host.querySelector('input[aria-label="Hide from customers: Doing"]')
    );
    expect(sw.checked).toBe(true);
    click(sw);
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT')).toBe(true));
    expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({
      team_id: 'team-1',
      hidden_for: [],
    });
  });

  it('the /admin/statuses alias opens the same page', async () => {
    const { host } = await open(base, ['workflow.read'], '/admin/statuses');
    await waitFor(() => expect(host.textContent).toContain('Statuses are part of a workflow'));
    expect(host.querySelector('h1')?.textContent).toBe('Workflows');
  });

  it('keeps a restored archived workflow read only', async () => {
    const routes = { ...base, [`GET /workflows/${WF_ID}`]: workflow({ archived_at: 'x' }) };
    const { host } = await open(routes, EDITOR);
    await waitFor(() => expect(host.textContent).toContain('This workflow is archived'));
    expect(button(host, /^Restore$/)).toBeTruthy();
    expect(button(host, /Edit: Doing/)?.hasAttribute('disabled')).toBe(true);
  });
});
