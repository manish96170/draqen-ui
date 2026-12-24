import { Popover as AriaPopover, Dialog, DialogTrigger } from 'react-aria-components';
import { cx } from '../../primitives/cx.js';
import { focusInitialAny } from '../../primitives/initial-focus.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './Popover.css?dq';

/**
 * Anchored popover with interactive content (a dialog, not a menu). `trigger` is one React Aria pressable (Button,
 * IconButton); it gets `aria-expanded`. Opens in the app's layer root, moves focus to the first focusable element,
 * closes on Esc (top layer only) or an outside press, and returns focus to the trigger. `label` (translated) names
 * it. `children` may be a function receiving `{ close }`.
 * @typedef {{ trigger: import('react').ReactNode, label: string, open?: boolean, defaultOpen?: boolean,
 *   onOpenChange?: (open: boolean) => void, placement?: string, offset?: number, matchWidth?: boolean,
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
        data-match-width={matchWidth ? '' : undefined}
      >
        <Dialog aria-label={label} className="dq-popover__dialog" ref={focusInitialAny}>
          {children}
        </Dialog>
      </AriaPopover>
    </DialogTrigger>
  );
}
