import { KitFrame } from '../../test/kit-frame.jsx';
import { RadioGroup } from './index.jsx';

const options = [
  { id: 'free', label: 'Free' },
  { id: 'team', label: 'Team' },
  { id: 'enterprise', label: 'Enterprise', disabled: true },
];

export const Vertical = () => (
  <KitFrame>
    <RadioGroup label="Plan" options={options} defaultValue="team" />
  </KitFrame>
);

export const Horizontal = () => (
  <KitFrame>
    <RadioGroup label="Plan" orientation="horizontal" options={options} />
  </KitFrame>
);

export const Dark = () => (
  <KitFrame theme="dark">
    <RadioGroup label="Plan" options={options} defaultValue="free" />
  </KitFrame>
);
