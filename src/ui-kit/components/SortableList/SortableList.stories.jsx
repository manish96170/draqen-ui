import { useState } from 'react';
import { KitFrame } from '../../test/kit-frame.jsx';
import { SortableList } from './index.jsx';

const base = ['Triage', 'Backlog', 'Todo', 'In Progress'].map((n) => ({ id: n, label: n }));
const Demo = ({ initial = base }) => {
  const [items, setItems] = useState(initial);
  return (
    <SortableList label="Statuses" items={items} onReorder={setItems} renderItem={(i) => i.label} />
  );
};

/** Focus a row: Space lifts, arrows move, Space drops, Esc cancels; Alt+Arrow moves directly. All announced. */
export const Default = () => (
  <KitFrame>
    <Demo />
  </KitFrame>
);
export const Single = () => (
  <KitFrame>
    <Demo initial={base.slice(0, 1)} />
  </KitFrame>
);
export const Empty = () => (
  <KitFrame>
    <Demo initial={[]} />
  </KitFrame>
);
