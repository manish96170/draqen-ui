import { useImeSafeEnter } from '../../ime/use-ime-safe-enter.js';
import { chainHandlers } from '../../primitives/chain.js';
import { cx } from '../../primitives/cx.js';
import { useFieldProps } from '../../primitives/field-context.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './Input.css?dq';

/**
 * Single-line text input. Inside a FormField it takes the id, description and invalid state from it. `onEnter`
 * runs for a real Enter only (not the Enter that confirms an IME candidate). `variant="title"` is the large
 * borderless inline-title style; it still needs a label (`aria-label` or a FormField).
 * @typedef {{ invalid?: boolean, variant?: 'default' | 'title', onEnter?: (e: import('react').KeyboardEvent<HTMLInputElement>) => void,
 *   className?: string } & Omit<import('react').ComponentProps<'input'>, 'className'>} InputProps
 * @param {InputProps} props
 */
export function Input({
  invalid,
  variant = 'default',
  onEnter,
  className,
  type = 'text',
  ...rest
}) {
  useKitStyles('input', css);
  const ime = useImeSafeEnter((e) => onEnter?.(/** @type {any} */ (e)));
  const f = useFieldProps({ ...rest, invalid });
  const handlers = onEnter ? chainHandlers(ime, rest) : rest;
  return (
    <input
      type={type}
      {...handlers}
      id={f.id}
      required={f.required}
      aria-describedby={f.describedBy}
      aria-invalid={f.invalid ? 'true' : undefined}
      data-invalid={f.invalid ? '' : undefined}
      className={cx('dq-input', variant === 'title' && 'dq-input--title', className)}
    />
  );
}
