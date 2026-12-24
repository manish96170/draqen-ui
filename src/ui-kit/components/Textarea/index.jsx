import { cx } from '../../primitives/cx.js';
import { useFieldProps } from '../../primitives/field-context.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from '../Input/Input.css?dq';

/**
 * Multi-line text input; Enter inserts a line break. Inside a FormField it takes the id, description and invalid
 * state from it.
 * @typedef {{ invalid?: boolean, className?: string } & Omit<import('react').ComponentProps<'textarea'>, 'className'>} TextareaProps
 * @param {TextareaProps} props
 */
export function Textarea({ invalid, rows = 3, className, ...rest }) {
  useKitStyles('input', css);
  const f = useFieldProps({ ...rest, invalid });
  return (
    <textarea
      rows={rows}
      {...rest}
      id={f.id}
      required={f.required}
      aria-describedby={f.describedBy}
      aria-invalid={f.invalid ? 'true' : undefined}
      data-invalid={f.invalid ? '' : undefined}
      className={cx('dq-textarea', className)}
    />
  );
}
