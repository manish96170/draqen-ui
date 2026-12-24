import { KitFrame } from '../../test/kit-frame.jsx';
import { Stack } from '../Stack/index.jsx';
import { Select } from './index.jsx';

const options = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
  { id: 'urgent', label: 'Urgent', disabled: true },
];

export const States = () => (
  <KitFrame>
    <Stack dir="col">
      <Select aria-label="Priority" options={options} placeholder="Choose priority" />
      <Select aria-label="Selected" options={options} defaultValue="medium" />
      <Select aria-label="Invalid" options={options} invalid />
      <Select aria-label="Disabled" options={options} disabled defaultValue="low" />
    </Stack>
  </KitFrame>
);

export const Dark = () => (
  <KitFrame theme="dark">
    <Select aria-label="Priority" options={options} defaultValue="high" />
  </KitFrame>
);
