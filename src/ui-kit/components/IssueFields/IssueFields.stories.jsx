import { useState } from 'react';
import { KitFrame } from '../../test/kit-frame.jsx';
import { Stack } from '../Stack/index.jsx';
import { AssigneePicker, LabelPicker, PriorityPicker, StatusPicker } from './index.jsx';

const statuses = [
  { id: 's1', name: 'Backlog', category: 'backlog' },
  { id: 's2', name: 'In progress', category: 'started' },
  { id: 's3', name: 'Done', category: 'completed' },
];
const members = [
  { id: 'u1', name: 'Ada Lovelace' },
  { id: 'u2', name: 'Grace Hopper' },
];
const labels = [
  { id: 'l1', name: 'Bug', color: '#E5484D' },
  { id: 'l2', name: 'Docs', color: '#3E8AF0' },
];

function All(/** @type {{ bare?: boolean }} */ { bare }) {
  const [s, setS] = useState('s2');
  const [p, setP] = useState(2);
  const [a, setA] = useState(/** @type {string | null} */ ('u1'));
  const [l, setL] = useState(['l1']);
  return (
    <Stack>
      <StatusPicker bare={bare} statuses={statuses} value={s} onChange={setS} />
      <PriorityPicker bare={bare} value={p} onChange={setP} />
      <AssigneePicker bare={bare} members={members} value={a} onChange={setA} />
      <LabelPicker labels={labels} value={l} onChange={setL} />
    </Stack>
  );
}
export const Full = () => (
  <KitFrame>
    <All />
  </KitFrame>
);
export const Bare = () => (
  <KitFrame>
    <All bare />
  </KitFrame>
);
export const Dark = () => (
  <KitFrame theme="dark">
    <All />
  </KitFrame>
);
