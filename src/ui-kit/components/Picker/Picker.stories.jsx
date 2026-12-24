import { useState } from 'react';
import { KitFrame } from '../../test/kit-frame.jsx';
import { Button } from '../Button/index.jsx';
import { Stack } from '../Stack/index.jsx';
import { Picker } from './index.jsx';

const options = ['Apple', 'Banana', 'Cherry', 'Damson', 'Elderberry', 'Fig'].map((l) => ({
  id: l.toLowerCase(),
  label: l,
}));
const many = Array.from({ length: 500 }, (_, i) => ({ id: `n${i}`, label: `Option ${i + 1}` }));

function Single() {
  const [v, setV] = useState('banana');
  return (
    <Picker
      label="Fruit"
      options={options}
      value={v}
      onChange={setV}
      trigger={<Button>{v}</Button>}
    />
  );
}
function Multi() {
  const [v, setV] = useState(['apple']);
  return (
    <Picker
      multi
      label="Fruits"
      options={options}
      value={v}
      onChange={setV}
      trigger={<Button>{v.length} chosen</Button>}
    />
  );
}
const remote = (/** @type {string} */ q) =>
  new Promise((r) =>
    setTimeout(
      () => r(options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase()))),
      600,
    ),
  );

export const States = () => (
  <KitFrame>
    <Stack>
      <Single />
      <Multi />
      <Picker
        label="Many"
        options={many}
        onChange={() => {}}
        trigger={<Button>500 options (capped)</Button>}
      />
      <Picker
        label="Remote"
        load={remote}
        onChange={() => {}}
        trigger={<Button>Remote search</Button>}
      />
    </Stack>
  </KitFrame>
);

export const Open = () => (
  <KitFrame theme="dark">
    <Picker
      label="Fruit"
      options={options}
      value="fig"
      onChange={() => {}}
      open
      trigger={<Button>Open</Button>}
    />
  </KitFrame>
);

export const Rtl = () => (
  <KitFrame dir="rtl">
    <Multi />
  </KitFrame>
);
