import { KitFrame } from '../../test/kit-frame.jsx';
import { Stack } from '../Stack/index.jsx';
import { SlaCountdown } from './index.jsx';

export const States = () => (
  <KitFrame>
    <Stack dir="col" align="start">
      <SlaCountdown minutes={130} kind="First response" />
      <SlaCountdown minutes={30} kind="Resolution" />
      <SlaCountdown minutes={-15} />
      <SlaCountdown minutes={600} paused />
      <SlaCountdown minutes={null} />
      <SlaCountdown minutes={3 * 1440 + 90} />
    </Stack>
  </KitFrame>
);

export const DarkRtl = () => (
  <KitFrame theme="dark" dir="rtl">
    <Stack dir="col" align="start">
      <SlaCountdown minutes={30} />
      <SlaCountdown minutes={-75} />
    </Stack>
  </KitFrame>
);
