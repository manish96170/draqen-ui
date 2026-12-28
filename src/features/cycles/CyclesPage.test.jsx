// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../ui-kit/test/axe.js';
import { click, press } from '../../ui-kit/test/overlay.testkit.jsx';
import { NAV, apiError, cycle, mountCycles, settle } from './cycles.testkit.jsx';

const LIST = {
  nodes: [
    cycle('c1', 1, 'completed'),
    cycle('c2', 2, 'current', { name: 'Spring push' }),
    cycle('c3', 3, 'upcoming', { counters: {} }),
  ],
  page_info: { end_cursor: null, has_next_page: false },
};
const base = { 'GET /me/navigation': NAV, 'GET /cycles': LIST };
const text = (/** @type {Element} */ e) => e.textContent ?? '';
const button = (/** @type {ParentNode} */ s, /** @type {RegExp} */ re) =>
  /** @type {HTMLElement} */ ([...s.querySelectorAll('button')].find((b) => re.test(text(b))));

describe('CyclesPage', () => {
  it('loads the team cycles by the resolved team id and groups them by state', async () => {
    const { host, calls } = await mountCycles({ routes: base });
    await vi.waitFor(() => expect(host.querySelectorAll('h2')).toHaveLength(3));
    const list = calls.find((c) => c.path === '/cycles');
    expect(list?.query).toMatchObject({ team_id: 'team-1', first: 100 });
    expect([...host.querySelectorAll('h2')].map(text)).toEqual([
      'Current',
      'Upcoming',
      'Completed',
    ]);
    expect(host.textContent).toContain('Spring push');
    expect(host.textContent).toContain('Cycle 3');
    expect(host.querySelector('[role=progressbar]')).not.toBeNull();
    expect(await axeViolations(host)).toEqual([]);
  });

  it('shows a skeleton first, then an empty state that depends on the permission', async () => {
    const empty = {
      ...base,
      'GET /cycles': { nodes: [], page_info: { end_cursor: null, has_next_page: false } },
    };
    const ro = await mountCycles({ routes: empty });
    await vi.waitFor(() => expect(ro.host.textContent).toContain('No cycles yet'));
    expect(ro.host.textContent).toContain('Ask a team admin');
    expect(button(ro.host, /New cycle/)).toBeUndefined();
    const rw = await mountCycles({ routes: empty, permissions: ['cycle.read', 'cycle.manage'] });
    await vi.waitFor(() => expect(rw.host.textContent).toContain('Create the first one'));
    expect(button(rw.host, /New cycle/)).toBeTruthy();
  });

  it('an error shows Try again and a retry loads the list', async () => {
    let fail = true;
    const routes = {
      ...base,
      'GET /cycles': () => (fail ? apiError(500, 'server_error') : LIST),
    };
    const { host } = await mountCycles({ routes });
    await vi.waitFor(() => expect(host.textContent).toContain('Could not load cycles'));
    expect(host.querySelector('[role=alert]')).not.toBeNull();
    fail = false;
    click(button(host, /Try again/));
    await vi.waitFor(() => expect(host.textContent).toContain('Spring push'));
  });

  it('a 403 shows the forbidden screen', async () => {
    const routes = {
      ...base,
      'GET /cycles': apiError(403, 'forbidden'),
    };
    const { host } = await mountCycles({ routes });
    await vi.waitFor(() => expect(host.textContent).toContain('You do not have access'));
  });

  it('opens the detail drawer with the keyboard and keeps the unmounted operations disabled', async () => {
    const routes = {
      ...base,
      'GET /cycles/c2': LIST.nodes[1],
      'GET /cycles/c2/capacity': {
        capacity_total: 18,
        planned_total: 17,
        rows: [
          {
            user_id: 'u1',
            unit: 'points',
            capacity: 10,
            effective_capacity: 10,
            planned: 12,
            over_capacity: true,
          },
        ],
      },
    };
    const { host, layer } = await mountCycles({
      routes,
      permissions: ['cycle.read', 'cycle.manage', 'cycle.complete'],
    });
    await vi.waitFor(() => expect(host.querySelectorAll('tbody tr').length).toBe(3));
    const row = /** @type {HTMLElement} */ (
      [...host.querySelectorAll('tbody tr')].find((r) => text(r).includes('Spring push'))
    );
    act(() => row.focus());
    press('Enter', row);
    await vi.waitFor(() => expect(layer.textContent).toContain('Over capacity'));
    const disabled = [
      'Edit',
      'Complete cycle',
      'Undo completion',
      'Edit capacity',
      'Review note',
      'Charts',
    ];
    for (const name of disabled) {
      const b = [...layer.querySelectorAll('button')].find((x) => text(x).trim() === name);
      expect(b?.hasAttribute('disabled') || b?.getAttribute('aria-disabled') === 'true').toBe(true);
    }
    expect(button(layer, /Delete/).hasAttribute('disabled')).toBe(true);
  });

  it('the create dialog asks for both dates before it sends anything', async () => {
    const { host, layer, calls } = await mountCycles({
      routes: base,
      permissions: ['cycle.read', 'cycle.manage'],
    });
    await vi.waitFor(() => expect(button(host, /New cycle/)).toBeTruthy());
    click(button(host, /New cycle/));
    await vi.waitFor(() => expect(layer.textContent).toContain('Create cycle'));
    click(button(layer, /^Create cycle$/));
    await settle();
    expect(layer.textContent).toContain('Choose a start date and an end date.');
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
  });

  it('deletes an upcoming cycle after confirmation and reloads, and explains a refusal', async () => {
    let gone = false;
    let refuse = true;
    const routes = {
      ...base,
      'GET /cycles': () => (gone ? { ...LIST, nodes: LIST.nodes.slice(0, 2) } : LIST),
      'GET /cycles/c3': LIST.nodes[2],
      'GET /cycles/c3/capacity': { capacity_total: 0, planned_total: 0, rows: [] },
      'DELETE /cycles/c3': () =>
        refuse ? apiError(409, 'cycle_has_issues') : ((gone = true), null),
    };
    const { host, layer, calls } = await mountCycles({
      routes,
      permissions: ['cycle.read', 'cycle.manage'],
    });
    await vi.waitFor(() => expect(host.querySelectorAll('tbody tr').length).toBe(3));
    const row = /** @type {HTMLElement} */ (
      [...host.querySelectorAll('tbody tr')].find((r) => text(r).includes('Cycle 3'))
    );
    press('Enter', row);
    await vi.waitFor(() => expect(button(layer, /^Delete$/)).toBeTruthy());
    click(button(layer, /^Delete$/));
    await vi.waitFor(() => expect(layer.textContent).toContain('Delete this cycle?'));
    click(button(layer, /Delete cycle/));
    await vi.waitFor(() => expect(layer.textContent).toContain('holds issues'));
    refuse = false;
    click(button(layer, /Delete cycle/));
    await vi.waitFor(() => expect(host.querySelectorAll('tbody tr').length).toBe(2));
    expect(calls.filter((c) => c.method === 'DELETE')).toHaveLength(2);
  });
});
