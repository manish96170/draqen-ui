import { KitFrame } from '../../test/kit-frame.jsx';
import { EntitlementLock } from './index.jsx';
export const Locked = () => (
  <KitFrame>
    <EntitlementLock feature="reports" features={[]} plan="Pro">
      Reports
    </EntitlementLock>
  </KitFrame>
);
