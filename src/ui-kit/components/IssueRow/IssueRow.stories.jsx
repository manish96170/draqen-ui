import { useState } from 'react';
import { KitFrame } from '../../test/kit-frame.jsx';
import { PriorityPicker, StatusPicker } from '../IssueFields/index.jsx';
import { GroupHeaderRow, IssueRow } from './index.jsx';

const issue = {
  id: 'i1',
  key: 'ENG-12',
  title: 'Fix the login redirect on the mobile web build',
  dueDate: '2026-03-12',
  subDone: 1,
  subCount: 3,
  labels: [{ id: 'a', name: 'Bug', color: '#E5484D' }],
};
const statuses = [{ id: 's1', name: 'In progress', category: 'started' }];

function Demo(/** @type {{ selected?: boolean }} */ p) {
  const [open, setOpen] = useState(true);
  const [sel, setSel] = useState(!!p.selected);
  return (
    <div style={{ containerType: 'inline-size' }}>
      <GroupHeaderRow
        title="In progress"
        count={2}
        collapsed={!open}
        onToggle={() => setOpen(!open)}
      />
      {open && (
        <IssueRow
          issue={issue}
          selected={sel}
          onSelect={(_, on) => setSel(on)}
          priority={<PriorityPicker bare value={2} onChange={() => {}} />}
          status={<StatusPicker bare statuses={statuses} value="s1" onChange={() => {}} />}
          updated="2d"
          actions={[{ id: 'mv', label: 'Move to…' }]}
        />
      )}
    </div>
  );
}
export const Default = () => (
  <KitFrame>
    <Demo />
  </KitFrame>
);
export const Selected = () => (
  <KitFrame>
    <Demo selected />
  </KitFrame>
);
export const Dark = () => (
  <KitFrame theme="dark">
    <Demo selected />
  </KitFrame>
);
export const Rtl = () => (
  <KitFrame dir="rtl">
    <Demo />
  </KitFrame>
);
