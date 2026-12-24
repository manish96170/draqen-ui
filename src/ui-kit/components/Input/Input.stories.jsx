import { KitFrame } from '../../test/kit-frame.jsx';
import { Stack } from '../Stack/index.jsx';
import { Input } from './index.jsx';

export const States = () => (
  <KitFrame>
    <Stack dir="col">
      <Input aria-label="Default" placeholder="Placeholder" />
      <Input aria-label="Invalid" invalid defaultValue="bad value" />
      <Input aria-label="Read only" readOnly defaultValue="Read only" />
      <Input aria-label="Disabled" disabled defaultValue="Disabled" />
      <Input aria-label="Title" variant="title" defaultValue="Inline title" />
    </Stack>
  </KitFrame>
);

export const Dark = () => (
  <KitFrame theme="dark">
    <Stack dir="col">
      <Input aria-label="Default" placeholder="Placeholder" />
      <Input aria-label="Invalid" invalid defaultValue="bad value" />
    </Stack>
  </KitFrame>
);

export const Rtl = () => (
  <KitFrame dir="rtl">
    <Input aria-label="Name" defaultValue="مرحبا" />
  </KitFrame>
);
