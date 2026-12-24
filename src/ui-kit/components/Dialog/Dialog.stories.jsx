import { useState } from 'react';
import { KitFrame } from '../../test/kit-frame.jsx';
import { Button } from '../Button/index.jsx';
import { Input } from '../Input/index.jsx';
import { Dialog } from './index.jsx';

export const Basic = () => {
  const [open, setOpen] = useState(false);
  return (
    <KitFrame>
      <Button onPress={() => setOpen(true)}>Open dialog</Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Delete issue?"
        description="This can be undone for 10 seconds."
        footer={
          <>
            <Button onPress={() => setOpen(false)}>Cancel</Button>
            <Button variant="danger" onPress={() => setOpen(false)}>
              Delete
            </Button>
          </>
        }
      >
        Body content.
      </Dialog>
    </KitFrame>
  );
};

export const WithForm = () => (
  <KitFrame theme="dark">
    <Dialog defaultOpen title="Rename" size="sm">
      <Input aria-label="Name" defaultValue="Roadmap" />
    </Dialog>
  </KitFrame>
);
