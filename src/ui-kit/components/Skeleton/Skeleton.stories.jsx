import { KitFrame } from '../../test/kit-frame.jsx';
import { Skeleton } from './index.jsx';
import { Stack } from '../Stack/index.jsx';

export const Shapes = () => (
  <KitFrame>
    <Stack gap="5">
      <Skeleton circle width={32} height={32} />
      <div style={{ width: 240 }}>
        <Skeleton lines={3} />
      </div>
    </Stack>
  </KitFrame>
);
