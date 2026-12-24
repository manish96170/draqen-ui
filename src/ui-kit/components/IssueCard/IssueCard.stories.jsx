import { useState } from 'react';
import { ReorderLiveRegion, useReorderKeyboard } from '@/platform/dnd/index.js';
import { KitFrame } from '../../test/kit-frame.jsx';
import { Avatar } from '../Avatar/index.jsx';
import { PriorityIcon } from '../PriorityIcon/index.jsx';
import { Stack } from '../Stack/index.jsx';
import { IssueCard } from './index.jsx';

const mk = (/** @type {string} */ n) => ({
  id: n,
  key: `ENG-${n}`,
  title: `Task number ${n} with a longer title that wraps`,
  dueDate: '2026-03-12',
  labels: [{ id: 'l', name: 'Bug', color: '#E5484D' }],
});

function Column() {
  const [list, setList] = useState(['1', '2', '3']);
  const kit = useReorderKeyboard({
    ids: list,
    nameOf: (id) => `ENG-${id}`,
    onMove: (id, to, from) =>
      setList((l) => {
        const n = [...l];
        n.splice(from, 1);
        n.splice(to, 0, id);
        return n;
      }),
  });
  return (
    <Stack dir="col">
      {list.map((id) => (
        <IssueCard
          key={id}
          issue={mk(id)}
          priority={<PriorityIcon level={2} />}
          assignee={<Avatar name="Ada Lovelace" size={20} />}
          reorder={kit.itemProps(id)}
          selected={id === '2'}
          actions={[{ id: 'mv', label: 'Move to…' }]}
        />
      ))}
      <ReorderLiveRegion message={kit.message} />
    </Stack>
  );
}
export const Reorderable = () => (
  <KitFrame>
    <Column />
  </KitFrame>
);
export const Dark = () => (
  <KitFrame theme="dark">
    <Column />
  </KitFrame>
);
