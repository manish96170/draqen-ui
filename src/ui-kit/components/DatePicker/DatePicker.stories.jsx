import { useState } from 'react';
import { KitFrame } from '../../test/kit-frame.jsx';
import { DatePicker } from './index.jsx';

function Demo(
  /** @type {{ initial?: string | null, min?: string, max?: string }} */ { initial = null, ...p },
) {
  const [v, setV] = useState(initial);
  return <DatePicker label="Due date" value={v} onChange={setV} {...p} />;
}
export const Empty = () => (
  <KitFrame>
    <Demo />
  </KitFrame>
);
export const WithValue = () => (
  <KitFrame>
    <Demo initial="2026-03-12" />
  </KitFrame>
);
export const MinMax = () => (
  <KitFrame>
    <Demo initial="2026-03-12" min="2026-03-05" max="2026-03-25" />
  </KitFrame>
);
export const Rtl = () => (
  <KitFrame dir="rtl">
    <Demo initial="2026-03-12" />
  </KitFrame>
);
