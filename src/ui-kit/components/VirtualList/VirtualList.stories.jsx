import { useState } from 'react';
import { KitFrame } from '../../test/kit-frame.jsx';
import { VirtualList } from './index.jsx';

/** @param {{ i: number }} p */
const Row = ({ i }) => <div style={{ padding: '0 8px', lineHeight: '2rem' }}>Row {i + 1}</div>;
const box = { height: 360, width: 420, border: '1px solid var(--dq-border-subtle)' };

export const TenThousandRows = () => {
  const [a, setA] = useState(0);
  return (
    <KitFrame>
      <div style={box}>
        <VirtualList
          label="Rows"
          count={10000}
          activeIndex={a}
          onActiveChange={setA}
          renderRow={(i) => <Row i={i} />}
        />
      </div>
    </KitFrame>
  );
};

export const Loading = () => (
  <KitFrame>
    <div style={box}>
      <VirtualList label="Rows" count={0} loading renderRow={() => null} />
    </div>
  </KitFrame>
);

export const Empty = () => (
  <KitFrame>
    <div style={box}>
      <VirtualList label="Rows" count={0} renderRow={() => null} />
    </div>
  </KitFrame>
);
