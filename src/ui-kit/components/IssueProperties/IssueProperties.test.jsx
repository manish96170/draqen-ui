// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountShadow } from '../../test/mount-shadow.testkit.jsx';
import { click, mountOverlay, settle } from '../../test/overlay.testkit.jsx';
import { IssueProperties } from './index.jsx';

const data = {
  statuses: [
    { id: 's1', name: 'Todo', category: 'unstarted' },
    { id: 's2', name: 'Doing', category: 'started' },
  ],
  members: [{ id: 'u1', name: 'Ada' }],
  labels: [{ id: 'l1', name: 'Bug', color: '#E5484D' }],
  projects: [{ id: 'p1', name: 'Launch' }],
  cycles: [],
  issue: {
    statusId: 's1',
    priority: 2,
    assigneeId: 'u1',
    labelIds: ['l1'],
    projectId: 'p1',
    dueDate: '2026-04-02',
    estimate: 3,
  },
};
const rowLabels = (/** @type {ParentNode} */ r) =>
  [...r.querySelectorAll('.dq-prop__label')].map((n) => n.textContent);

describe('IssueProperties', () => {
  it('renders the rows, leaves out empty reference lists, passes axe', async () => {
    const { host } = await mountOverlay(<IssueProperties {...data} onChange={() => {}} />);
    expect(rowLabels(host)).toEqual([
      'Status',
      'Priority',
      'Assignee',
      'Labels',
      'Project',
      'Due date',
      'Estimate',
    ]);
    expect(host.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe(
      'Issue properties',
    );
    expect(await axeViolations(host)).toEqual([]);
  });

  it('terms rename the labels', async () => {
    const { host } = await mountOverlay(
      <IssueProperties
        {...data}
        terms={{ status: 'Stage', project: 'Programme' }}
        onChange={() => {}}
      />,
    );
    expect(rowLabels(host)).toContain('Stage');
    expect(rowLabels(host)).toContain('Programme');
    expect(rowLabels(host)).not.toContain('Status');
  });

  it('emits a patch with only the changed field', async () => {
    const onChange = vi.fn();
    const { host } = await mountOverlay(<IssueProperties {...data} onChange={onChange} />);
    click(/** @type {Element} */ (host.querySelector('button[aria-label="Status: Todo"]')));
    await settle();
    click(
      /** @type {Element} */ (
        [...document.querySelectorAll('[role="option"]')].find((o) =>
          o.textContent?.includes('Doing'),
        )
      ),
    );
    await settle();
    expect(onChange).toHaveBeenCalledWith({ statusId: 's2' });
    click(/** @type {Element} */ (host.querySelector('button[aria-label="Project: Launch"]')));
    await settle();
    click(
      /** @type {Element} */ (
        [...document.querySelectorAll('[role="option"]')].find((o) =>
          o.textContent?.includes('None'),
        )
      ),
    );
    await settle();
    expect(onChange).toHaveBeenLastCalledWith({ projectId: null });
  });

  it('read-only shows values as text without buttons', async () => {
    const { host } = await mountOverlay(<IssueProperties {...data} readOnly onChange={() => {}} />);
    expect(host.querySelectorAll('button').length).toBe(0);
    expect(host.textContent).toContain('Todo');
    expect(host.textContent).toContain('Ada');
    expect(host.textContent).toContain('Launch');
    expect(await axeViolations(host)).toEqual([]);
  });

  it('works inside a shadow root', async () => {
    const shadow = await mountShadow(<IssueProperties {...data} onChange={() => {}} />);
    expect(shadow.querySelectorAll('.dq-prop').length).toBe(7);
  });
});
