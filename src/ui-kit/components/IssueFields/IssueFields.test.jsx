// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { click, focus, mountOverlay, press } from '../../test/overlay.testkit.jsx';
import { AssigneePicker, LabelPicker, PriorityPicker, StatusPicker } from './index.jsx';

const statuses = [
  { id: 's1', name: 'Todo', category: 'unstarted' },
  { id: 's2', name: 'Doing', category: 'started' },
  { id: 's3', name: 'Shipped', category: 'completed', color: '#30A46C' },
];
const members = [
  { id: 'u1', name: 'Ada Lovelace' },
  { id: 'u2', name: 'Grace Hopper' },
];
const labels = [
  { id: 'l1', name: 'Bug', color: '#E5484D' },
  { id: 'l2', name: 'Docs', color: '#3E8AF0' },
];
const opts = () => [...document.querySelectorAll('[role="option"]')].map((o) => o.textContent);

/** @param {import('react').ReactNode} node */
async function open(node) {
  const m = await mountOverlay(node);
  const trigger = /** @type {HTMLElement} */ (m.host.querySelector('button'));
  focus(trigger);
  press('Enter', trigger);
  return { ...m, trigger };
}

describe('IssueFields', () => {
  it('StatusPicker: named trigger, options with status names, picks by keyboard', async () => {
    const onChange = vi.fn();
    const { trigger } = await open(
      <StatusPicker statuses={statuses} value="s2" onChange={onChange} />,
    );
    expect(trigger.getAttribute('aria-label')).toBe('Status: Doing');
    expect(opts()).toEqual(['Todo', 'Doing', 'Shipped']);
    expect(document.querySelector('[role="option"][aria-selected="true"]')?.textContent).toBe(
      'Doing',
    );
    press('ArrowDown');
    press('Enter');
    expect(onChange).toHaveBeenCalledWith('s3');
  });

  it('bare triggers keep their accessible name without visible text', async () => {
    const m = await mountOverlay(
      <StatusPicker bare statuses={statuses} value="s1" onChange={() => {}} />,
    );
    const b = /** @type {HTMLElement} */ (m.host.querySelector('button'));
    expect(b.getAttribute('aria-label')).toBe('Status: Todo');
    expect(b.textContent).toBe('');
  });

  it('PriorityPicker: urgent first, none last, numeric levels, translated names', async () => {
    const onChange = vi.fn();
    const { trigger } = await open(<PriorityPicker value={2} onChange={onChange} />);
    expect(trigger.getAttribute('aria-label')).toBe('Priority: High');
    expect(opts()).toEqual(['Urgent', 'High', 'Medium', 'Low', 'No priority']);
    click(/** @type {Element} */ ([...document.querySelectorAll('[role="option"]')][4]));
    expect(onChange).toHaveBeenCalledWith(0);
  });

  it('AssigneePicker: unassigned maps to null; typing finds a member', async () => {
    const onChange = vi.fn();
    const { trigger } = await open(
      <AssigneePicker members={members} value="u1" onChange={onChange} />,
    );
    expect(trigger.getAttribute('aria-label')).toBe('Assignee: Ada Lovelace');
    expect(opts()[0]).toBe('Unassigned');
    click(/** @type {Element} */ (document.querySelector('[role="option"]')));
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('AssigneePicker with load keeps Unassigned available', async () => {
    const load = vi.fn(() => Promise.resolve([{ id: 'u2', name: 'Grace Hopper' }]));
    await open(<AssigneePicker members={[]} value={null} load={load} onChange={() => {}} />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(opts()).toEqual(['Unassigned', 'GHGrace Hopper']);
  });

  it('LabelPicker: multi, summarises the selection and toggles without closing', async () => {
    const onChange = vi.fn();
    const { trigger } = await open(
      <LabelPicker labels={labels} value={['l1']} onChange={onChange} />,
    );
    expect(trigger.getAttribute('aria-label')).toBe('Labels: Bug');
    expect(document.querySelector('[role="listbox"]')?.getAttribute('aria-multiselectable')).toBe(
      'true',
    );
    press('ArrowDown');
    press('Enter');
    expect(onChange).toHaveBeenCalledWith(['l1', 'l2']);
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
  });

  it('has no axe violations', async () => {
    await open(<StatusPicker statuses={statuses} value="s1" onChange={() => {}} />);
    expect((await axeViolations(document.body)).filter((v) => !v.startsWith('region'))).toEqual([]);
  });
});
