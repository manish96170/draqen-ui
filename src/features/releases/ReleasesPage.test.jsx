// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../ui-kit/test/axe.js';
import { click, press } from '../../ui-kit/test/overlay.testkit.jsx';
import { NAV, apiError, mountReleases, release, settle } from './releases.testkit.jsx';

const LIST = {
  nodes: [
    release('r1', 'Aurora 1.0', 'released', { release_date: '2026-11-20', progress_pct: 100 }),
    release('r2', 'Aurora 1.1', 'in_progress', { release_date: '2027-01-15', progress_pct: 25 }),
    release('r3', 'Aurora 2.0', 'planned'),
    release('r4', 'Legacy 0.9', 'archived'),
  ],
  page_info: { end_cursor: null, has_next_page: false },
};
const ISSUES = {
  nodes: [
    {
      id: 'i1',
      identifier: 'ENG-1',
      title: 'Crash on startup',
      status_category: 'completed',
      status_id: 's1',
    },
  ],
  page_info: { end_cursor: null, has_next_page: false },
  hidden_count: 2,
};
const base = { 'GET /me/navigation': NAV, 'GET /versions': LIST };
const MANAGE = ['version.read', 'version.manage', 'release.read', 'release.manage'];
const text = (/** @type {Element} */ e) => e.textContent ?? '';
const button = (/** @type {ParentNode} */ s, /** @type {RegExp} */ re) =>
  /** @type {HTMLElement} */ ([...s.querySelectorAll('button')].find((b) => re.test(text(b))));
const rowOf = (/** @type {ParentNode} */ s, /** @type {string} */ name) =>
  /** @type {HTMLElement} */ (
    [...s.querySelectorAll('tbody tr')].find((r) => text(r).includes(name))
  );

describe('ReleasesPage', () => {
  it('lists the releases without the archived ones and has no axe violations', async () => {
    const { host, calls } = await mountReleases({ routes: base });
    await vi.waitFor(() => expect(host.querySelectorAll('tbody tr')).toHaveLength(3));
    expect(calls.find((c) => c.path === '/versions')?.query).toMatchObject({
      include_archived: true,
      first: 100,
    });
    expect(host.textContent).toContain('Aurora 1.1');
    expect(host.textContent).not.toContain('Legacy 0.9');
    expect(host.querySelector('[data-tour-id="releases.list.table"]')).not.toBeNull();
    expect(host.textContent).toContain('Not available yet');
    expect(await axeViolations(host)).toEqual([]);
  });

  it('filters by state and name and shows the filtered empty state', async () => {
    const { host } = await mountReleases({ routes: base });
    await vi.waitFor(() => expect(host.querySelectorAll('tbody tr')).toHaveLength(3));
    const box = /** @type {HTMLInputElement} */ (host.querySelector('input'));
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    act(() => {
      set?.call(box, 'zzz');
      box.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await vi.waitFor(() => expect(host.textContent).toContain('No releases match'));
  });

  it('shows the empty state depending on the permission', async () => {
    const empty = {
      ...base,
      'GET /versions': { nodes: [], page_info: { end_cursor: null, has_next_page: false } },
    };
    const ro = await mountReleases({ routes: empty });
    await vi.waitFor(() => expect(ro.host.textContent).toContain('No releases yet'));
    expect(ro.host.textContent).toContain('Ask a release manager');
    expect(button(ro.host, /New release/)).toBeUndefined();
    const rw = await mountReleases({ routes: empty, permissions: MANAGE });
    await vi.waitFor(() => expect(rw.host.textContent).toContain('Create the first release'));
    expect(button(rw.host, /New release/)).toBeTruthy();
  });

  it('an error shows Try again and a retry loads the list; a 403 shows the forbidden screen', async () => {
    let fail = true;
    const { host } = await mountReleases({
      routes: { ...base, 'GET /versions': () => (fail ? apiError(500, 'server_error') : LIST) },
    });
    await vi.waitFor(() => expect(host.textContent).toContain('Could not load releases'));
    fail = false;
    click(button(host, /Try again/));
    await vi.waitFor(() => expect(host.textContent).toContain('Aurora 1.1'));
    const denied = await mountReleases({
      routes: { ...base, 'GET /versions': apiError(403, 'forbidden') },
    });
    await vi.waitFor(() => expect(denied.host.textContent).toContain('You do not have access'));
  });

  it('opens the detail with the keyboard, shows the scope and keeps unmounted operations disabled', async () => {
    const routes = {
      ...base,
      'GET /versions/r2': LIST.nodes[1],
      'GET /versions/r2/issues': ISSUES,
    };
    const { host, layer, calls } = await mountReleases({ routes, permissions: MANAGE });
    await vi.waitFor(() => expect(rowOf(host, 'Aurora 1.1')).toBeTruthy());
    const row = rowOf(host, 'Aurora 1.1');
    act(() => row.focus());
    press('Enter', row);
    await vi.waitFor(() => expect(layer.textContent).toContain('Crash on startup'));
    expect(calls.find((c) => c.path === '/versions/r2/issues')?.query).toMatchObject({
      kind: 'fix',
    });
    expect(layer.textContent).toContain('2 issues are hidden from you.');
    for (const name of [
      'Release notes',
      'Publish',
      'Announce',
      'Move unresolved',
      'Pipeline usage',
    ]) {
      const b = [...layer.querySelectorAll('button')].find((x) => text(x).trim() === name);
      expect(b?.hasAttribute('disabled') || b?.getAttribute('aria-disabled') === 'true').toBe(true);
    }
    expect(button(layer, /^Edit$/)).toBeTruthy();
  });

  it('a read-only member has no create, edit or delete', async () => {
    const routes = {
      ...base,
      'GET /versions/r2': LIST.nodes[1],
      'GET /versions/r2/issues': ISSUES,
    };
    const { host, layer } = await mountReleases({ routes });
    await vi.waitFor(() => expect(rowOf(host, 'Aurora 1.1')).toBeTruthy());
    press('Enter', rowOf(host, 'Aurora 1.1'));
    await vi.waitFor(() => expect(layer.textContent).toContain('Crash on startup'));
    expect(button(layer, /^Edit$/)).toBeUndefined();
    expect(button(layer, /^Delete$/)).toBeUndefined();
    expect(button(host, /New release/)).toBeUndefined();
  });

  it('create asks for a name before it sends and then posts with an Idempotency-Key', async () => {
    const created = release('r9', 'Next', 'planned');
    const routes = {
      ...base,
      'POST /versions': { version: created, last_sync_id: 1, success: true },
    };
    const { host, layer, calls } = await mountReleases({ routes, permissions: MANAGE });
    await vi.waitFor(() => expect(button(host, /New release/)).toBeTruthy());
    click(button(host, /New release/));
    await vi.waitFor(() => expect(layer.textContent).toContain('Create release'));
    click(button(layer, /^Create release$/));
    await settle();
    expect(layer.textContent).toContain('Enter a name for the release.');
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
    const input = /** @type {HTMLInputElement} */ (layer.querySelector('input'));
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    act(() => {
      set?.call(input, 'Next');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    click(button(layer, /^Create release$/));
    await vi.waitFor(() => expect(calls.some((c) => c.method === 'POST')).toBe(true));
    const post = calls.find((c) => c.method === 'POST');
    expect(post?.body).toMatchObject({ name: 'Next', scope_type: 'workspace' });
    expect(post?.headers?.['Idempotency-Key']).toBeTruthy();
  });

  it('deletes after confirmation, reloads, and explains a refusal', async () => {
    let gone = false;
    let refuse = true;
    const routes = {
      ...base,
      'GET /versions': () => (gone ? { ...LIST, nodes: LIST.nodes.slice(0, 1) } : LIST),
      'GET /versions/r3': LIST.nodes[2],
      'GET /versions/r3/issues': {
        nodes: [],
        page_info: { end_cursor: null, has_next_page: false },
      },
      'DELETE /versions/r3': () =>
        refuse ? apiError(409, 'release_published') : ((gone = true), null),
    };
    const { host, layer, calls } = await mountReleases({ routes, permissions: MANAGE });
    await vi.waitFor(() => expect(host.querySelectorAll('tbody tr')).toHaveLength(3));
    press('Enter', rowOf(host, 'Aurora 2.0'));
    await vi.waitFor(() => expect(button(layer, /^Delete$/)).toBeTruthy());
    click(button(layer, /^Delete$/));
    await vi.waitFor(() => expect(layer.textContent).toContain('Delete this release?'));
    click(button(layer, /Delete release/));
    await vi.waitFor(() => expect(layer.textContent).toContain('published release'));
    refuse = false;
    click(button(layer, /Delete release/));
    await vi.waitFor(() => expect(host.querySelectorAll('tbody tr')).toHaveLength(1));
    expect(calls.filter((c) => c.method === 'DELETE')).toHaveLength(2);
  });

  it('edit sends expected_version and a name clash is explained', async () => {
    let clash = true;
    const routes = {
      ...base,
      'GET /versions/r2': LIST.nodes[1],
      'GET /versions/r2/issues': ISSUES,
      'PATCH /versions/r2': () =>
        clash
          ? apiError(409, 'version_name_taken')
          : { version: LIST.nodes[1], last_sync_id: 2, success: true },
    };
    const { host, layer, calls } = await mountReleases({ routes, permissions: MANAGE });
    await vi.waitFor(() => expect(rowOf(host, 'Aurora 1.1')).toBeTruthy());
    press('Enter', rowOf(host, 'Aurora 1.1'));
    await vi.waitFor(() => expect(button(layer, /^Edit$/)).toBeTruthy());
    click(button(layer, /^Edit$/));
    await vi.waitFor(() => expect(layer.textContent).toContain('Save changes'));
    click(button(layer, /Save changes/));
    await vi.waitFor(() => expect(layer.textContent).toContain('already exists'));
    clash = false;
    click(button(layer, /Save changes/));
    await vi.waitFor(() => expect(layer.textContent).not.toContain('Save changes'));
    const patches = calls.filter((c) => c.method === 'PATCH');
    expect(patches).toHaveLength(2);
    expect(patches[0].body).toMatchObject({ expected_version: 1, name: 'Aurora 1.1' });
    expect(patches[0].headers['Idempotency-Key']).toBe(patches[1].headers['Idempotency-Key']);
  });

  it('a retry after a failure sends a new Idempotency-Key when the body changed', async () => {
    let n = 0;
    const routes = {
      ...base,
      'POST /versions': () =>
        ++n < 3
          ? apiError(409, 'version_name_taken')
          : { version: release('r9', 'C', 'planned'), success: true },
    };
    const { host, layer, calls } = await mountReleases({ routes, permissions: MANAGE });
    await vi.waitFor(() => expect(button(host, /New release/)).toBeTruthy());
    click(button(host, /New release/));
    await vi.waitFor(() => expect(layer.querySelector('input')).toBeTruthy());
    const type = (/** @type {string} */ v) => {
      const input = /** @type {HTMLInputElement} */ (layer.querySelector('input'));
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      act(() => {
        set?.call(input, v);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
    };
    type('A');
    click(button(layer, /^Create release$/));
    await vi.waitFor(() => expect(layer.textContent).toContain('already exists'));
    click(button(layer, /^Create release$/));
    await vi.waitFor(() => expect(calls.filter((c) => c.method === 'POST')).toHaveLength(2));
    await vi.waitFor(() =>
      expect(button(layer, /^Create release$/).getAttribute('aria-busy')).toBeNull(),
    );
    type('B');
    click(button(layer, /^Create release$/));
    await vi.waitFor(() => expect(calls.filter((c) => c.method === 'POST')).toHaveLength(3));
    const keys = calls.filter((c) => c.method === 'POST').map((c) => c.headers['Idempotency-Key']);
    expect(keys[0]).toBe(keys[1]);
    expect(keys[2]).not.toBe(keys[0]);
  });

  it('formats a date-only release date without shifting the day, and translates the status', async () => {
    const routes = {
      ...base,
      'GET /versions/r2': LIST.nodes[1],
      'GET /versions/r2/issues': ISSUES,
    };
    const { host, layer } = await mountReleases({ routes });
    await vi.waitFor(() => expect(rowOf(host, 'Aurora 1.1')).toBeTruthy());
    expect(text(rowOf(host, 'Aurora 1.1'))).toContain('Jan 15, 2027');
    expect(text(rowOf(host, 'Aurora 1.0'))).toContain('Nov 20, 2026');
    press('Enter', rowOf(host, 'Aurora 1.1'));
    await vi.waitFor(() => expect(layer.textContent).toContain('Release date Jan 15, 2027'));
    await vi.waitFor(() => expect(layer.textContent).toContain('Completed'));
  });
});
