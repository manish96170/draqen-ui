import { Button, Dialog, DialogTrigger, Heading, Modal, ModalOverlay } from 'react-aria-components';

// Overlay position is inline: our CSS never sets position/top/left (React Aria owns placement).
/** @type {import('react').CSSProperties} */
const overlayStyle = { position: 'fixed', inset: 0 };

/** Debug-only probe: a React Aria modal dialog (focus trap, Esc, focus return). */
export default function ProbeDialog() {
  return (
    <DialogTrigger>
      <Button className="dq-btn" data-testid="probe-open">
        Open dialog
      </Button>
      <ModalOverlay className="dq-overlay" style={overlayStyle} isDismissable>
        <Modal>
          <Dialog className="dq-dialog" data-testid="probe-dialog">
            {({ close }) => (
              <>
                <Heading slot="title" className="dq-heading">
                  Probe dialog
                </Heading>
                <Button className="dq-btn" data-testid="probe-first">
                  First
                </Button>{' '}
                <Button className="dq-btn" onPress={close} data-testid="probe-close">
                  Close
                </Button>
              </>
            )}
          </Dialog>
        </Modal>
      </ModalOverlay>
    </DialogTrigger>
  );
}
