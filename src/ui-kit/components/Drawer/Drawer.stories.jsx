import { useState } from 'react';
import { KitFrame } from '../../test/kit-frame.jsx';
import { Button } from '../Button/index.jsx';
import { Drawer } from './index.jsx';

export const Basic = () => {
  const [open, setOpen] = useState(false);
  return (
    <KitFrame>
      <Button onPress={() => setOpen(true)}>Open drawer</Button>
      <Drawer open={open} onOpenChange={setOpen} title="Filters">
        Drawer body
      </Drawer>
    </KitFrame>
  );
};

export const BottomSheet = () => (
  <KitFrame>
    <Drawer defaultOpen side="bottom" title="Filters">
      <p>Phone filter sheet</p>
    </Drawer>
  </KitFrame>
);

export const StartRtl = () => (
  <KitFrame dir="rtl">
    <Drawer defaultOpen side="start" title="Navigation">
      Start side follows the reading direction
    </Drawer>
  </KitFrame>
);
