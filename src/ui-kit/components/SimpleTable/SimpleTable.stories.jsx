import { KitFrame } from '../../test/kit-frame.jsx';
import { SimpleTable } from './index.jsx';

/** @type {any[]} */
const cols = [
  { id: 'name', header: 'Name' },
  { id: 'n', header: 'Count', align: 'end' },
];
const rows = [
  { id: '1', name: 'Alpha', n: 4 },
  { id: '2', name: 'Beta', n: 12 },
];

export const Default = () => (
  <KitFrame>
    <SimpleTable label="Demo" columns={cols} rows={rows} />
  </KitFrame>
);
export const Selectable = () => (
  <KitFrame>
    <SimpleTable label="Demo" columns={cols} rows={rows} selectedId="2" onRowClick={() => {}} />
  </KitFrame>
);
export const Empty = () => (
  <KitFrame>
    <SimpleTable label="Demo" columns={cols} rows={[]} />
  </KitFrame>
);
export const Loading = () => (
  <KitFrame>
    <SimpleTable label="Demo" columns={cols} rows={[]} loading />
  </KitFrame>
);
