import { KitFrame } from '../../test/kit-frame.jsx';
import { Stack } from '../Stack/index.jsx';
import { Textarea } from './index.jsx';

export const States = () => (
  <KitFrame>
    <Stack dir="col">
      <Textarea aria-label="Default" placeholder="Describe the issue" />
      <Textarea aria-label="Invalid" invalid defaultValue="Too short" />
      <Textarea aria-label="Disabled" disabled defaultValue="Disabled" />
    </Stack>
  </KitFrame>
);
