import { useState } from 'react';
import { KitFrame } from '../../test/kit-frame.jsx';
import { Avatar } from '../Avatar/index.jsx';
import { IssueCard } from '../IssueCard/index.jsx';
import { PriorityIcon } from '../PriorityIcon/index.jsx';
import { Board } from './index.jsx';

const mk = (/** @type {number} */ n) => ({
  id: `i${n}`,
  key: `ENG-${n}`,
  title: `Task ${n}: a title that may wrap onto two lines`,
  priority: (n % 4) + 1,
});
const seed = [
  { id: 'todo', title: 'Todo', items: [1, 2, 3].map(mk) },
  { id: 'doing', title: 'In progress', items: [4, 5].map(mk) },
  { id: 'done', title: 'Done', items: [] },
];

/** Applies the board's move to the columns. @param {typeof seed} cols @param {any} m */
export const applyMove = (cols, m) => {
  const item = cols.flatMap((c) => c.items).find((i) => i.id === m.id);
  const out = cols.map((c) => ({ ...c, items: c.items.filter((i) => i.id !== m.id) }));
  const to = /** @type {any} */ (out.find((c) => c.id === m.to.columnId));
  to.items.splice(m.to.index, 0, item);
  return out;
};

function Demo() {
  const [cols, setCols] = useState(seed);
  return (
    <Board
      label="Sprint board"
      columns={cols}
      onMove={(m) => setCols((c) => applyMove(c, m))}
      renderCard={(it, card) => (
        <IssueCard
          issue={it}
          priority={<PriorityIcon level={it.priority} />}
          assignee={<Avatar name="Ada Lovelace" size={20} />}
          {...card}
        />
      )}
    />
  );
}
export const Default = () => (
  <KitFrame>
    <Demo />
  </KitFrame>
);
export const Dark = () => (
  <KitFrame theme="dark">
    <Demo />
  </KitFrame>
);
export const Rtl = () => (
  <KitFrame dir="rtl">
    <Demo />
  </KitFrame>
);
