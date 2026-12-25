import { useState } from 'react';
import { KitFrame } from '../../test/kit-frame.jsx';
import { IssueProperties } from './index.jsx';

const data = {
  statuses: [
    { id: 's1', name: 'Todo', category: 'unstarted' },
    { id: 's2', name: 'In progress', category: 'started' },
    { id: 's3', name: 'Done', category: 'completed' },
  ],
  members: [
    { id: 'u1', name: 'Ada Lovelace' },
    { id: 'u2', name: 'Grace Hopper' },
  ],
  labels: [
    { id: 'l1', name: 'Bug', color: '#E5484D' },
    { id: 'l2', name: 'Feature', color: '#3E63DD' },
  ],
  projects: [{ id: 'p1', name: 'Launch' }],
  cycles: [{ id: 'y1', name: 'Cycle 12' }],
};

function Demo(/** @type {Record<string, any>} */ p) {
  const [issue, setIssue] = useState({
    statusId: 's2',
    priority: 2,
    assigneeId: 'u1',
    labelIds: ['l1'],
    projectId: 'p1',
    dueDate: '2026-04-02',
    estimate: 3,
  });
  return (
    <IssueProperties
      {...data}
      issue={issue}
      onChange={(patch) => setIssue((i) => ({ ...i, ...patch }))}
      {...p}
    />
  );
}
export const Editable = () => (
  <KitFrame>
    <Demo />
  </KitFrame>
);
export const Renamed = () => (
  <KitFrame>
    <Demo terms={{ status: 'Stage', project: 'Programme', labels: 'Tags' }} />
  </KitFrame>
);
export const ReadOnly = () => (
  <KitFrame>
    <Demo readOnly />
  </KitFrame>
);
