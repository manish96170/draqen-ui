import { useState } from 'react';
import { KitFrame } from '../../test/kit-frame.jsx';
import { FilterChips } from './index.jsx';

const START = [
  { id: 'a', fieldLabel: 'Status', opLabel: 'is', valueLabel: 'Open, Done' },
  { id: 'b', fieldLabel: 'Assignee', opLabel: 'is not', valueLabel: 'Ada' },
  { id: 'c', fieldLabel: 'Label', opLabel: 'is', valueLabel: 'Bug' },
];

export const Removable = () => {
  const [fs, setFs] = useState(START);
  return (
    <KitFrame>
      <FilterChips
        filters={fs}
        onRemove={(id) => setFs(fs.filter((f) => f.id !== id))}
        onClear={() => setFs([])}
      />
    </KitFrame>
  );
};
