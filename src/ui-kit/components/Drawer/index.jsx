import { Dialog as AriaDialog, Modal, ModalOverlay } from 'react-aria-components';
import { focusInitialField } from '../../primitives/initial-focus.js';
import { OverlayHead } from '../../primitives/OverlayHead.jsx';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './Drawer.css?dq';

// Overlay position is inline: our CSS never sets position/top/left (React Aria owns placement).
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
      <Modal className={cx('dq-drawer-modal', className)} data-side={side} data-size={size}>
        <AriaDialog className="dq-drawer" ref={focusInitialField}>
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
      </Modal>
    </ModalOverlay>
  );
}
