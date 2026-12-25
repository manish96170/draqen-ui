import { Dialog as AriaDialog, Modal, ModalOverlay } from 'react-aria-components';
import { enterModal } from '../../primitives/initial-focus.js';
import { OverlayHead } from '../../primitives/OverlayHead.jsx';
import { NestedLayer, useModalElement } from '../../primitives/modal-layer.jsx';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './Drawer.css?dq';

// The dialog is named by `aria-label`: React Aria links the title heading by `document.getElementById`, which cannot see
// into a shadow root. Overlay position is inline: our CSS never sets position/top/left (React Aria owns placement).
/** @type {import('react').CSSProperties} */
const overlayStyle = { position: 'fixed', inset: 0 };

/**
 * Modal side drawer (`side` "start" or "end", logical: it follows the reading direction) or bottom sheet
 * (`side="bottom"`, phone filters). Same behaviour as Dialog: focus trap, inert background, scroll lock, Esc and
 * outside press, focus return, layer-root rendering. `size` is the width (`sm` 20rem, `md`, `lg`), at most 90 %.
 * @typedef {{ open?: boolean, defaultOpen?: boolean, onOpenChange?: (open: boolean) => void, title: string,
 *   side?: 'start' | 'end' | 'bottom', size?: 'sm' | 'md' | 'lg', footer?: import('react').ReactNode,
 *   closeLabel?: string, className?: string,
 *   children?: import('react').ReactNode | ((api: { close: () => void }) => import('react').ReactNode) }} DrawerProps
 * @param {DrawerProps} props
 */
export function Drawer({
  open,
  defaultOpen,
  onOpenChange,
  title,
  side = 'end',
  size = 'sm',
  footer,
  closeLabel,
  className,
  children,
}) {
  const [modalEl, modalRef] = useModalElement();
  useKitStyles('drawer', css);
  return (
    <ModalOverlay
      isOpen={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      isDismissable
      className="dq-drawer-overlay"
      data-side={side}
      style={overlayStyle}
    >
      <Modal
        ref={modalRef}
        className={cx('dq-drawer-modal', className)}
        data-side={side}
        data-size={size}
      >
        <NestedLayer container={modalEl}>
          <AriaDialog className="dq-drawer" aria-label={title} ref={enterModal}>
            {({ close }) => (
              <>
                <OverlayHead
                  prefix="dq-drawer"
                  title={title}
                  closeLabel={closeLabel}
                  onClose={close}
                />
                <div className="dq-drawer__body">
                  {typeof children === 'function' ? children({ close }) : children}
                </div>
                {footer && <footer className="dq-drawer__foot">{footer}</footer>}
              </>
            )}
          </AriaDialog>
        </NestedLayer>
      </Modal>
    </ModalOverlay>
  );
}
