import { KitFrame } from '../../test/kit-frame.jsx';
import { PermissionGate } from './index.jsx';
export const Denied = () => (
  <KitFrame>
    <PermissionGate perm="edit" permissions={[]} mode="disable" disabledLabel="Edit">
      Edit
    </PermissionGate>
  </KitFrame>
);
