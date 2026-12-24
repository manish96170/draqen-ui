import { KitFrame } from '../../test/kit-frame.jsx';
import { Button } from '../Button/index.jsx';
import { StatusScreen } from './index.jsx';

export const Forbidden = () => (
  <KitFrame>
    <StatusScreen kind="forbidden" actions={<Button variant="primary">Request access</Button>} />
  </KitFrame>
);

export const NotFound = () => (
  <KitFrame>
    <StatusScreen kind="not_found" actions={<Button>Go home</Button>} />
  </KitFrame>
);

export const Banned = () => (
  <KitFrame theme="dark">
    <StatusScreen kind="banned" meta="Reference: req_8f3a" />
  </KitFrame>
);

export const Maintenance = () => (
  <KitFrame>
    <StatusScreen kind="maintenance" />
  </KitFrame>
);
