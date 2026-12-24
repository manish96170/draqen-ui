import { KitFrame } from '../../test/kit-frame.jsx';
import { Stack } from '../Stack/index.jsx';
import { Checkbox } from './index.jsx';

export const States = () => (
  <KitFrame>
    <Stack dir="col">
      <Checkbox label="Unchecked" />
      <Checkbox label="Checked" defaultChecked />
      <Checkbox label="Mixed" indeterminate />
      <Checkbox label="Invalid" invalid />
      <Checkbox label="Disabled" disabled defaultChecked />
      <Checkbox label="Read only" readOnly defaultChecked />
    </Stack>
  </KitFrame>
);

export const Dark = () => (
  <KitFrame theme="dark">
    <Stack dir="col">
      <Checkbox label="Unchecked" />
      <Checkbox label="Checked" defaultChecked />
    </Stack>
  </KitFrame>
);
