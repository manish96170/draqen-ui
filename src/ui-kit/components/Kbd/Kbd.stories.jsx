import { KitFrame } from '../../test/kit-frame.jsx';
import { Kbd } from './index.jsx';
import { Stack } from '../Stack/index.jsx';

export const Chords = () => (
  <KitFrame>
    <Stack>
      <Kbd keys="Mod+K" />
      <Kbd keys="g i" />
      <Kbd keys="Shift+Enter" />
    </Stack>
  </KitFrame>
);
