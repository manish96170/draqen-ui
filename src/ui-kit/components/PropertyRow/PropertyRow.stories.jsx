import { KitFrame } from '../../test/kit-frame.jsx';
import { Button } from '../Button/index.jsx';
import { Stack } from '../Stack/index.jsx';
import { PriorityIcon } from '../PriorityIcon/index.jsx';
import { PropertyRow } from './index.jsx';

export const Sidebar = () => (
  <KitFrame>
    <Stack dir="col" align="stretch" gap="2">
      <PropertyRow label="Priority">
        <Button variant="ghost" size="sm" icon="flag">
          High
        </Button>
      </PropertyRow>
      <PropertyRow label="Created" readOnly>
        <PriorityIcon level={2} decorative /> Today
      </PropertyRow>
    </Stack>
  </KitFrame>
);
