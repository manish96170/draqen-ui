import { KitFrame } from '../../test/kit-frame.jsx';
import { Stack } from '../Stack/index.jsx';
import { SecurityLevelChip } from './index.jsx';

export const Levels = () => (
  <KitFrame>
    <Stack>
      <SecurityLevelChip name="Internal" />
      <SecurityLevelChip name="Confidential" color="#d13438" />
    </Stack>
  </KitFrame>
);
