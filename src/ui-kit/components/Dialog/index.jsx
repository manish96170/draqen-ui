import { useId } from 'react';
import { Dialog as AriaDialog, Modal, ModalOverlay } from 'react-aria-components';
import { enterModal } from '../../primitives/initial-focus.js';
import { OverlayHead } from '../../primitives/OverlayHead.jsx';
import { NestedLayer, useModalElement } from '../../primitives/modal-layer.jsx';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './Dialog.css?dq';

// Overlay position is inline: our CSS never sets position/top/left (React Aria owns placement).
/** @type {import('react').CSSProperties} */
const overlayStyle = { position: 'fixed', inset: 0 };

/**
 * Modal dialog on React Aria: focus trap, inert background, scroll lock, Esc and outside press, focus return. It
 * renders in the app's layer root. `title` (translated) is required; `hideTitle` keeps it for screen readers only.
 * Focus starts on `[data-autofocus]`, else the first form control, else the dialog (never the close button).
 * `dismissible={false}` removes Esc, the outside press and the close button (gate dialogs mid-submit).
 * `alert` makes it an alertdialog. `children` may be a function receiving `{ close }`.
 * @typedef {{ open?: boolean, defaultOpen?: boolean, onOpenChange?: (open: boolean) => void, title: string,
 *   hideTitle?: boolean, description?: string, size?: 'sm' | 'md' | 'lg' | 'xl' | 'fit', dismissible?: boolean,
 *   alert?: boolean, footer?: import('react').ReactNode, closeLabel?: string, className?: string,
 *   children?: import('react').ReactNode | ((api: { close: () => void }) => import('react').ReactNode) }} DialogProps
 * @param {DialogProps} props
 */
export function Dialog({
  open,
  defaultOpen,
  onOpenChange,
  title,
  hideTitle,
  description,
  size = 'md',
  dismissible = true,
  alert,
  footer,
  closeLabel,
  className,
  children,
}) {
  const [modalEl, modalRef] = useModalElement();
  useKitStyles('dialog', css);
  const descId = `dq-${useId()}`;
  return (
    <ModalOverlay
      isOpen={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      isDismissable={dismissible}
      isKeyboardDismissDisabled={!dismissible}
      className="dq-dialog-overlay"
      style={overlayStyle}
    >
      <Modal ref={modalRef} className={cx('dq-dialog-modal', className)} data-size={size}>
        <NestedLayer container={modalEl}>
          <AriaDialog
            role={alert ? 'alertdialog' : 'dialog'}
            aria-describedby={description ? descId : undefined}
            className="dq-dialog"
            ref={enterModal}
          >
            {({ close }) => (
              <>
                <OverlayHead
                  prefix="dq-dialog"
                  title={title}
                  hideTitle={hideTitle}
                  closeLabel={closeLabel}
                  onClose={dismissible ? close : undefined}
                />
                {description && (
                  <p id={descId} className="dq-dialog__desc">
                    {description}
                  </p>
                )}
                <div className="dq-dialog__body">
                  {typeof children === 'function' ? children({ close }) : children}
                </div>
                {footer && <footer className="dq-dialog__foot">{footer}</footer>}
              </>
            )}
          </AriaDialog>
        </NestedLayer>
      </Modal>
    </ModalOverlay>
  );
}
