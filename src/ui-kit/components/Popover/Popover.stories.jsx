import { KitFrame } from '../../test/kit-frame.jsx';
import { Button } from '../Button/index.jsx';
import { Popover } from './index.jsx';

export const Basic = () => (
  <KitFrame>
    <Popover label="Details" trigger={<Button>Open popover</Button>}>
      <p style={{ margin: 12, width: 240 }}>Popover content. Press Esc to close.</p>
    </Popover>
  </KitFrame>
);

export const CloseFromInside = () => (
  <KitFrame>
    <Popover label="Confirm" trigger={<Button>Close from inside</Button>}>
      {({ close }) => (
        <div style={{ padding: 12 }}>
          <Button onPress={close}>Close</Button>
        </div>
      )}
    </Popover>
  </KitFrame>
);

export const Dark = () => (
  <KitFrame theme="dark">
    <Popover label="Details" defaultOpen trigger={<Button>Open popover</Button>}>
      <p style={{ margin: 12 }}>Dark theme</p>
    </Popover>
  </KitFrame>
);
