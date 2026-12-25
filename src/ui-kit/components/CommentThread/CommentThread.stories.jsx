import { useState } from 'react';
import { KitFrame } from '../../test/kit-frame.jsx';
import { CommentThread } from './index.jsx';

const seed = [
  {
    id: 'c1',
    author: { id: 'u1', name: 'Ada Lovelace' },
    body: 'Reproduced on staging.',
    internal: true,
    createdAt: '2026-03-10T09:30:00Z',
  },
  {
    id: 'c2',
    author: { id: 'u2', name: 'Grace Hopper' },
    body: 'Fix is in review, thanks for your patience.',
    createdAt: '2026-03-11T14:05:00Z',
  },
];

function Demo(/** @type {Record<string, any>} */ p) {
  const [list, setList] = useState(seed);
  return (
    <CommentThread
      comments={list}
      onDelete={(id) => setList((l) => l.filter((c) => c.id !== id))}
      onSubmit={(c) =>
        setList((l) => [
          ...l,
          {
            ...c,
            id: `n${l.length}`,
            author: { id: 'me', name: 'Me' },
            createdAt: new Date().toISOString(),
          },
        ])
      }
      {...p}
    />
  );
}
export const Staff = () => (
  <KitFrame>
    <Demo />
  </KitFrame>
);
export const CustomerView = () => (
  <KitFrame>
    <Demo canInternal={false} comments={seed.filter((c) => !c.internal)} />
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
