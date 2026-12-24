import { useState } from 'react';
import { KitFrame } from '../../test/kit-frame.jsx';
import { TreeView } from './index.jsx';

const base = [
  { id: 'a', title: 'Handbook' },
  { id: 'b', title: 'Release process', parentId: 'a' },
  { id: 'c', title: 'On-call', parentId: 'a' },
  { id: 'd', title: 'Design principles' },
];

export const Default = () => {
  const [nodes, setNodes] = useState(/** @type {any[]} */ (base));
  const [sel, setSel] = useState('b');
  return (
    <KitFrame>
      <TreeView
        label="Docs"
        nodes={nodes}
        selectedId={sel}
        onSelect={setSel}
        onMove={(id, p) => setNodes((l) => l.map((n) => (n.id === id ? { ...n, parentId: p } : n)))}
      />
    </KitFrame>
  );
};
export const ReadOnly = () => (
  <KitFrame>
    <TreeView label="Docs" nodes={base} selectedId="c" readOnly />
  </KitFrame>
);
export const Empty = () => (
  <KitFrame>
    <TreeView label="Docs" nodes={[]} />
  </KitFrame>
);
