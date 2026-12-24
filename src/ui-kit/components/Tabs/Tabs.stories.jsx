import { useState } from 'react';
import { KitFrame } from '../../test/kit-frame.jsx';
import { TabPanel, Tabs } from './index.jsx';

const items = [
  { id: 'all', label: 'All issues', count: 128 },
  { id: 'active', label: 'Active', count: 12 },
  { id: 'backlog', label: 'Backlog', disabled: true },
  { id: 'done', label: 'Done' },
];
function Demo(/** @type {{ activation?: 'auto' | 'manual' }} */ p) {
  const [v, setV] = useState('all');
  return (
    <>
      <Tabs items={items} label="Views" value={v} onChange={setV} {...p} />
      {items.map((t) => (
        <TabPanel key={t.id} id={t.id} value={v}>
          <p>Panel for {t.label}</p>
        </TabPanel>
      ))}
    </>
  );
}
export const Auto = () => (
  <KitFrame>
    <Demo />
  </KitFrame>
);
export const Manual = () => (
  <KitFrame>
    <Demo activation="manual" />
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
