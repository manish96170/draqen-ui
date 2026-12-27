import { KitFrame } from '../../test/kit-frame.jsx';
import { PrefRow } from './index.jsx';
export const Managed = () => (
  <KitFrame>
    <PrefRow label="Reduce motion" kind="switch" value locked from="Workspace" />
  </KitFrame>
);
