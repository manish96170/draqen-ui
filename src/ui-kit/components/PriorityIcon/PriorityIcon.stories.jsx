import { KitFrame } from '../../test/kit-frame.jsx';
import { Stack } from '../Stack/index.jsx';
import { PriorityIcon } from './index.jsx';

export const Levels = () => (
  <KitFrame>
    <Stack gap="5">
      {[0, 1, 2, 3, 4].map((l) => (
        <PriorityIcon key={l} level={l} size="lg" />
      ))}
    </Stack>
  </KitFrame>
);

export const Dark = () => (
  <KitFrame theme="dark">
    <Stack gap="5">
      {[0, 1, 2, 3, 4].map((l) => (
        <PriorityIcon key={l} level={l} />
      ))}
    </Stack>
  </KitFrame>
);
