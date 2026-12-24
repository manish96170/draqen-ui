import { useState } from 'react';
import { KitFrame } from '../../test/kit-frame.jsx';
import { SearchBar } from './index.jsx';

const FIELDS = [
  { id: 'status', label: 'status', hint: 'Status' },
  { id: 'assignee', label: 'assignee', hint: 'Person' },
  { id: 'label', label: 'label' },
];

/** @param {{ initial?: string, initialChips?: { id: string, label: string }[] }} props */
function Demo({ initial = '', initialChips = [] }) {
  const [v, setV] = useState(initial);
  const [chips, setChips] = useState(initialChips);
  return (
    <div style={{ width: 520 }}>
      <SearchBar
        value={v}
        onChange={setV}
        chips={chips}
        fields={FIELDS}
        onRemoveChip={(id) => setChips(chips.filter((c) => c.id !== id))}
        onAddChip={(f) => setChips([...chips, { id: f.id + chips.length, label: `@${f.label}` }])}
      />
    </div>
  );
}

export const Empty = () => (
  <KitFrame>
    <Demo />
  </KitFrame>
);
export const WithChips = () => (
  <KitFrame>
    <Demo initial="checkout" initialChips={[{ id: 'a', label: '@status: Open' }]} />
  </KitFrame>
);
export const Suggesting = () => (
  <KitFrame>
    <Demo initial="checkout @" />
  </KitFrame>
);
