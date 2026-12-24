import { KitFrame } from '../../test/kit-frame.jsx';
import { Stack } from '../Stack/index.jsx';
import { ProgressRing } from './index.jsx';

export const Tones = () => (
  <KitFrame>
    <Stack gap="5">
      <ProgressRing value={25} label="Accent" />
      <ProgressRing value={60} label="Success" tone="success" />
      <ProgressRing value={80} label="Warning" tone="warning" size="lg" />
      <ProgressRing value={95} label="Danger" tone="danger" size="sm" />
      <ProgressRing value={30} label="Points" valueText="3 of 10">
        3/10
      </ProgressRing>
    </Stack>
  </KitFrame>
);

export const Dark = () => (
  <KitFrame theme="dark">
    <ProgressRing value={70} label="Done" tone="success" />
  </KitFrame>
);
