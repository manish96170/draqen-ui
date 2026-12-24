import { KitFrame } from '../../test/kit-frame.jsx';
import { Stack } from './index.jsx';

export const Layouts = () => (
  <KitFrame>
    <Stack dir="col" gap="5" align="stretch">
      <Stack gap="2">
        <span>one</span>
        <span>two</span>
      </Stack>
      <Stack justify="between">
        <span>start</span>
        <span>end</span>
      </Stack>
    </Stack>
  </KitFrame>
);
