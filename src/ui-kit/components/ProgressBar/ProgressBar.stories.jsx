import { KitFrame } from '../../test/kit-frame.jsx';
import { ProgressBar } from './index.jsx';
import { Stack } from '../Stack/index.jsx';

export const Tones = () => (
  <KitFrame>
    <Stack dir="col" gap="5" align="stretch">
      <ProgressBar value={40} label="Accent" />
      <ProgressBar value={70} label="Success" tone="success" />
      <ProgressBar value={90} label="Danger" tone="danger" />
      <ProgressBar label="Indeterminate" />
    </Stack>
  </KitFrame>
);
