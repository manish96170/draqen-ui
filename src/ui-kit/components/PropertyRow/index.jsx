import { useId } from 'react';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './PropertyRow.css?dq';

/**
 * Details-sidebar row: label and a value slot (usually a picker trigger). Pass `htmlFor` (the id of the control in
 * the slot) to make the label a real `<label>`; without it the row is a named group. `readOnly` only styles the value
 * (the slot content owns being non-interactive).
 * @param {{ label: string, htmlFor?: string, readOnly?: boolean, className?: string, children?: import('react').ReactNode }} props
 */
export function PropertyRow({ label, htmlFor, readOnly, className, children }) {
  useKitStyles('property-row', css);
  const id = useId();
  const group = htmlFor ? {} : { role: 'group', 'aria-labelledby': id };
  return (
    <div className={cx('dq-prop', className)} {...group}>
      {htmlFor ? (
        <label className="dq-prop__label" htmlFor={htmlFor}>
          {label}
        </label>
      ) : (
        <span className="dq-prop__label" id={id}>
          {label}
        </span>
      )}
      <div className="dq-prop__value" data-readonly={readOnly ? '' : undefined}>
        {children}
      </div>
    </div>
  );
}
