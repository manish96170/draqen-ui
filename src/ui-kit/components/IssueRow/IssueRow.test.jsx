// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { click, focus, mountOverlay, press } from '../../test/overlay.testkit.jsx';
import { PriorityIcon } from '../PriorityIcon/index.jsx';
import { StatusIcon } from '../StatusIcon/index.jsx';
import { VirtualList } from '../VirtualList/index.jsx';
import { GroupHeaderRow, IssueRow, issueRowKeyDown } from './index.jsx';

const issue = {
  id: 'i1',
  key: 'ENG-12',
  title: 'Fix the login redirect',
  dueDate: '2026-03-12',
  labels: [
    { id: 'a', name: 'Bug', color: '#E5484D' },
    { id: 'b', name: 'Auth', color: '#3E8AF0' },
    { id: 'c', name: 'Third', color: '#30A46C' },
  ],
  subDone: 1,
  subCount: 3,
};
/** @param {Record<string, any>} [p] */
const row = (p = {}) => (
  <IssueRow
    issue={issue}
    priority={<PriorityIcon level={2} />}
    status={<StatusIcon category="started" label="Doing" />}
    updated="2d"
    {...p}
  />
);
const el = () => /** @type {HTMLElement} */ (document.querySelector('[data-issue-id]'));

describe('IssueRow', () => {
  it('renders the anatomy store-free: key, title, slots, 2 labels, formatted due, sub count', async () => {
    const h = await mountOverlay(row());
    expect(h.host.textContent).toContain('ENG-12');
    expect(h.host.textContent).toContain('Fix the login redirect');
    expect(h.host.textContent).toContain('1/3');
    expect(h.host.textContent).toContain('Mar 12');
    expect(h.host.querySelectorAll('.dq-chip').length).toBe(2);
    expect(h.host.querySelector('[aria-label="Doing"]')).not.toBeNull();
    expect(el().getAttribute('aria-label')).toBe('ENG-12 Fix the login redirect');
  });

  it('Space toggles selection, Enter opens; keys from inner controls are ignored', async () => {
    const onSelect = vi.fn();
    const onOpen = vi.fn();
    await mountOverlay(row({ onSelect, onOpen, selected: false }));
    focus(el());
    press(' ');
    expect(onSelect).toHaveBeenCalledWith('i1', true);
    press('Enter');
    expect(onOpen).toHaveBeenCalledWith('i1');
    onOpen.mockClear();
    press('Enter', /** @type {Element} */ (document.querySelector('.dq-irow__title')));
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('selected state: checked box, aria name, data hook (not colour only)', async () => {
    await mountOverlay(row({ selected: true, active: true }));
    const box = /** @type {HTMLInputElement} */ (document.querySelector('input[type="checkbox"]'));
    expect(box.checked).toBe(true);
    expect(box.getAttribute('aria-label')).toBe('Select ENG-12');
    expect(el().hasAttribute('data-selected')).toBe(true);
    expect(el().hasAttribute('data-active')).toBe(true);
  });

  it('actions menu is the keyboard route to row commands', async () => {
    const onSelect = vi.fn();
    await mountOverlay(row({ actions: [{ id: 'mv', label: 'Move to…', onSelect }] }));
    const more = /** @type {HTMLElement} */ (
      document.querySelector('button[aria-label="Actions for ENG-12"]')
    );
    focus(more);
    press('Enter', more);
    click(
      /** @type {Element} */ (
        [...document.querySelectorAll('[role="menuitem"]')].find(
          (m) => m.textContent === 'Move to…',
        )
      ),
    );
    expect(onSelect).toHaveBeenCalled();
  });

  it('opens on title click and has no axe violations', async () => {
    const onOpen = vi.fn();
    const h = await mountOverlay(row({ onOpen }));
    click(/** @type {Element} */ (h.host.querySelector('.dq-irow__title')));
    expect(onOpen).toHaveBeenCalledWith('i1');
    expect((await axeViolations(h.host)).filter((v) => !v.startsWith('region'))).toEqual([]);
  });
});

describe('GroupHeaderRow', () => {
  it('is a heading with a disclosure button that reports collapse state', async () => {
    const onToggle = vi.fn();
    const h = await mountOverlay(
      <GroupHeaderRow title="In progress" count={1234} collapsed onToggle={onToggle} />,
    );
    const b = /** @type {HTMLElement} */ (h.host.querySelector('button'));
    expect(b.getAttribute('aria-expanded')).toBe('false');
    expect(b.textContent).toContain('1,234');
    expect(h.host.querySelector('h3')).not.toBeNull();
    focus(b);
    press('Enter', b);
    click(b);
    expect(onToggle).toHaveBeenCalled();
    expect(await axeViolations(h.host)).toEqual([]);
  });
});

describe('IssueRow inside a VirtualList', () => {
  it('Enter opens and Space selects the active row through onRowKeyDown', async () => {
    const onOpen = vi.fn();
    const onSelect = vi.fn();
    const items = [issue, { ...issue, id: 'i2', key: 'ENG-13' }];
    await mountOverlay(
      <VirtualList
        role="list"
        label="Issues"
        count={2}
        rowHeight={32}
        rowKey={(i) => items[i].id}
        onRowKeyDown={(e, i) =>
          issueRowKeyDown(/** @type {any} */ (e), {
            id: items[i].id,
            selected: false,
            onSelect,
            onOpen,
          })
        }
        renderRow={(i) => <IssueRow issue={items[i]} tabIndex={-1} />}
      />,
    );
    focus(/** @type {HTMLElement} */ (document.querySelector('[data-row="0"]')));
    press('ArrowDown');
    press('Enter');
    expect(onOpen).toHaveBeenCalledWith('i2');
    press(' ');
    expect(onSelect).toHaveBeenCalledWith('i2', true);
  });
});
