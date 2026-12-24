// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import css from './DataTable.css?dq';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { focus, press } from '../../test/overlay.testkit.jsx';
import { DataTable } from './index.jsx';

const columns = [
  { id: 'name', header: 'Name', sortable: true, width: 200 },
  { id: 'n', header: 'Score', width: 100 },
];
const data = Array.from({ length: 500 }, (_, i) => ({ id: `r${i}`, name: `Item ${i}`, n: i }));
const T = (/** @type {any} */ p) => <DataTable label="Demo" columns={columns} rows={data} {...p} />;

describe('DataTable', () => {
  it('is a grid counting the header, with virtual rows indexed from 2', async () => {
    const host = await mountKit(<T />);
    expect(host.querySelector('[role="grid"]')?.getAttribute('aria-rowcount')).toBe('501');
    expect(host.querySelector('[data-row="0"]')?.getAttribute('aria-rowindex')).toBe('2');
    expect(host.querySelectorAll('[role="columnheader"]')).toHaveLength(2);
    expect(host.querySelectorAll('[data-row]').length).toBeLessThan(60);
  });

  it('cycles sort with aria-sort and a chevron, not colour alone', async () => {
    const onSort = vi.fn();
    const host = await mountKit(<T onSort={onSort} />);
    const btn = /** @type {HTMLElement} */ (host.querySelector('.dq-table__sort'));
    expect(host.querySelector('[role="columnheader"]')?.getAttribute('aria-sort')).toBe('none');
    act(() => btn.click());
    expect(onSort).toHaveBeenLastCalledWith({ id: 'name', dir: 'asc' });
    const sorted = await mountKit(<T sort={{ id: 'name', dir: 'desc' }} onSort={onSort} />);
    expect(sorted.querySelector('[role="columnheader"]')?.getAttribute('aria-sort')).toBe(
      'descending',
    );
    expect(sorted.querySelector('.dq-table__sort svg')).not.toBeNull();
    act(() => /** @type {HTMLElement} */ (sorted.querySelector('.dq-table__sort')).click());
    expect(onSort).toHaveBeenLastCalledWith(null);
  });

  it('resizes from the keyboard (8 px steps, minimum clamp)', async () => {
    const host = await mountKit(<T />);
    const grip = /** @type {HTMLElement} */ (host.querySelector('[role="separator"]'));
    expect(grip.getAttribute('aria-label')).toBe('Resize column Name');
    expect(grip.getAttribute('aria-valuenow')).toBe('200');
    focus(grip);
    press('ArrowRight');
    expect(grip.getAttribute('aria-valuenow')).toBe('208');
    press('ArrowLeft');
    press('ArrowLeft');
    expect(grip.getAttribute('aria-valuenow')).toBe('192');
    press('Home');
    expect(grip.getAttribute('aria-valuenow')).toBe('64');
  });

  it('keeps row focus while navigating, and opens or selects with keys', async () => {
    const onRowOpen = vi.fn();
    const onSelect = vi.fn();
    const host = await mountKit(<T onRowOpen={onRowOpen} onSelect={onSelect} />);
    focus(/** @type {HTMLElement} */ (host.querySelector('[data-row="0"]')));
    press('ArrowDown');
    expect(document.activeElement?.getAttribute('data-row')).toBe('1');
    press('Enter');
    expect(onRowOpen).toHaveBeenCalledWith(data[1]);
    press(' ');
    expect(onSelect).toHaveBeenCalledWith(data[1]);
    press('End');
    expect(document.activeElement?.getAttribute('aria-rowindex')).toBe('501');
  });

  it('marks the selected row and shows empty and loading states', async () => {
    const host = await mountKit(<T selectedId="r0" />);
    expect(host.querySelector('[data-row="0"]')?.getAttribute('aria-selected')).toBe('true');
    expect((await mountKit(<T rows={[]} />)).textContent).toContain('No rows');
    expect(
      (await mountKit(<T rows={[]} loading />)).querySelector('[aria-busy="true"]'),
    ).not.toBeNull();
  });

  it('gives the header one tab stop and moves between its controls with arrows', async () => {
    const host = await mountKit(
      <T columns={[...columns, { id: 'x', header: 'X', sortable: true }]} />,
    );
    const ctl = () => [
      ...host.querySelectorAll('.dq-table__head button, .dq-table__head [role="separator"]'),
    ];
    expect(ctl().filter((c) => c.getAttribute('tabindex') !== '-1')).toHaveLength(1);
    const first = /** @type {HTMLElement} */ (ctl()[0]);
    focus(first);
    press('ArrowRight');
    expect(document.activeElement).toBe(ctl()[1]);
    expect(ctl()[1].getAttribute('tabindex')).toBe('0');
    expect(ctl()[0].getAttribute('tabindex')).toBe('-1');
    press('ArrowDown');
    expect(document.activeElement).toBe(ctl()[2]);
    press('End');
    expect(document.activeElement).toBe(ctl().at(-1));
    press('ArrowUp');
    expect(document.activeElement).toBe(ctl().at(-2));
    focus(/** @type {HTMLElement} */ (ctl()[3]));
    press('Home');
    expect(document.activeElement).toBe(ctl()[0]);
  });

  it('has no axe violations', async () => {
    const host = await mountKit(<T selectedId="r1" sort={{ id: 'name', dir: 'asc' }} />);
    expect(await axeViolations(host)).toEqual([]);
  });

  it('sizes the handle and sort button from --dq-hit-min and sets no positioning', () => {
    expect(/\.dq-table__grip\s*\{[^}]*width:\s*var\(--dq-hit-min\)/.test(css.shadow)).toBe(true);
    expect(/\.dq-table__sort\s*\{[^}]*min-width:\s*var\(--dq-hit-min\)/.test(css.shadow)).toBe(
      true,
    );
    expect(/\.dq-table__sort\s*\{[^}]*min-height:\s*var\(--dq-hit-min\)/.test(css.shadow)).toBe(
      true,
    );
    expect(css.shadow).not.toMatch(/(^|[;{\s])(position|top|left|inset)\s*:/m);
    expect(css.shadow).toMatch(/forced-colors/);
  });
});
