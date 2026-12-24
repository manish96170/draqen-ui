import { useRef } from 'react';
import { useInteractOutside } from 'react-aria/useInteractOutside';
import { Popover as AriaPopover, Dialog, DialogTrigger } from 'react-aria-components';
import { cx } from '../../primitives/cx.js';
import { focusInitialAny } from '../../primitives/initial-focus.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './Popover.css?dq';

/** Non-modal popovers get no outside-press dismissal from React Aria; this adds it (the trigger is not outside).
 * @param {{ close: () => void, children?: import('react').ReactNode }} props */
function OutsideDismiss({ close, children }) {
  const ref = useRef(/** @type {HTMLDivElement | null} */ (null));
  useInteractOutside({
    ref,
    onInteractOutside: (e) => {
      const trigger = /** @type {Element} */ (e.target).closest('[aria-expanded="true"]');
      if (!trigger) close();
    },
  });
  return (
    <div ref={ref} style={{ display: 'contents' }}>
      {children}
    </div>
  );
}

/**
 * Anchored popover with interactive content (a dialog, not a menu). `trigger` is one React Aria pressable (Button,
 * IconButton); it gets `aria-expanded`. Opens in the app's layer root, moves focus to the first focusable element,
 * closes on Esc (top layer only) or an outside press, and returns focus to the trigger. `label` (translated) names
 * it. Non-modal by default (the page stays reachable); `modal` inerts the page behind it. `children` may be a function receiving `{ close }`.
 * @typedef {{ trigger: import('react').ReactNode, label: string, open?: boolean, defaultOpen?: boolean,
 *   onOpenChange?: (open: boolean) => void, placement?: string, offset?: number, matchWidth?: boolean, modal?: boolean,
 *   className?: string, children?: import('react').ReactNode | ((api: { close: () => void }) => import('react').ReactNode) }} PopoverProps
 * @param {PopoverProps} props
 */
export function Popover({
  trigger,
  label,
  open,
  defaultOpen,
  onOpenChange,
  placement = 'bottom start',
  offset = 6,
  matchWidth,
  modal,
  className,
  children,
}) {
  useKitStyles('popover', css);
  return (
    <DialogTrigger isOpen={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      {trigger}
      <AriaPopover
        className={cx('dq-popover', className)}
        placement={/** @type {any} */ (placement)}
        offset={offset}
        isNonModal={!modal}
        data-match-width={matchWidth ? '' : undefined}
      >
        <Dialog aria-label={label} className="dq-popover__dialog" ref={focusInitialAny}>
          {({ close }) => (
            <OutsideDismiss close={close}>
              {typeof children === 'function' ? children({ close }) : children}
            </OutsideDismiss>
          )}
        </Dialog>
      </AriaPopover>
    </DialogTrigger>
  );
}
