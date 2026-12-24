import { KitFrame } from '../../test/kit-frame.jsx';
import { Stack } from '../Stack/index.jsx';
import { StatTile } from './index.jsx';

export const Tones = () => (
  <KitFrame>
    <Stack>
      <StatTile label="Open" value="128" hint="12 more than last week" />
      <StatTile label="Done" value="54" tone="success" hint="Up 8%" />
      <StatTile label="At risk" value="7" tone="warning" hint="Due this week" />
      <StatTile label="Breached" value="3" tone="danger" hint="Needs action" />
    </Stack>
  </KitFrame>
);
