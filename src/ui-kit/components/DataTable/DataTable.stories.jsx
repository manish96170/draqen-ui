import { useState } from 'react';
import { KitFrame } from '../../test/kit-frame.jsx';
import { DataTable } from './index.jsx';

const base = Array.from({ length: 5000 }, (_, i) => ({
  id: `r${i}`,
  name: `Item ${i}`,
  owner: ['Ada', 'Grace', 'Linus'][i % 3],
  n: (i * 7919) % 1000,
}));
const columns = [
  { id: 'name', header: 'Name', sortable: true, width: 220 },
  { id: 'owner', header: 'Owner', sortable: true },
  { id: 'n', header: 'Score', sortable: true, width: 100 },
];

/** @param {{ id: string, dir: string }} s */
const byColumn = (s) => (/** @type {any} */ a, /** @type {any} */ b) =>
  (a[s.id] > b[s.id] ? 1 : -1) * (s.dir === 'asc' ? 1 : -1);

export const SortResize = () => {
  const [sort, setSort] = useState(/** @type {any} */ (null));
  const [sel, setSel] = useState('r1');
  const rows = sort ? [...base].sort(byColumn(sort)) : base;
  return (
    <KitFrame>
      <div style={{ height: 360 }}>
        <DataTable
          label="Demo"
          columns={columns}
          rows={rows}
          sort={sort}
          onSort={setSort}
          selectedId={sel}
          onSelect={(r) => setSel(r.id)}
        />
      </div>
    </KitFrame>
  );
};

export const AutoHeight = () => (
  <KitFrame>
    <DataTable autoHeight label="Auto" columns={columns} rows={base.slice(0, 3)} />
  </KitFrame>
);
export const Loading = () => (
  <KitFrame>
    <div style={{ height: 200 }}>
      <DataTable label="Loading" columns={columns} rows={[]} loading />
    </div>
  </KitFrame>
);
export const Empty = () => (
  <KitFrame>
    <div style={{ height: 200 }}>
      <DataTable label="Empty" columns={columns} rows={[]} />
    </div>
  </KitFrame>
);
export const Rtl = () => (
  <KitFrame dir="rtl">
    <div style={{ height: 240 }}>
      <DataTable label="RTL" columns={columns} rows={base.slice(0, 50)} />
    </div>
  </KitFrame>
);
