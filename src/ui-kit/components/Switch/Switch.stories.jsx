import { KitFrame } from '../../test/kit-frame.jsx';
import { Stack } from '../Stack/index.jsx';
import { Switch } from './index.jsx';

export const States = () => (
  <KitFrame>
    <Stack dir="col">
      <Switch label="Off" />
      <Switch label="On" defaultChecked />
      <Switch label="Disabled" disabled defaultChecked />
    </Stack>
  </KitFrame>
);

export const Rtl = () => (
  <KitFrame dir="rtl">
    <Switch label="مفعل" defaultChecked />
  </KitFrame>
);

export const Dark = () => (
  <KitFrame theme="dark">
    <Stack dir="col">
      <Switch label="Off" />
      <Switch label="On" defaultChecked />
    </Stack>
  </KitFrame>
);
