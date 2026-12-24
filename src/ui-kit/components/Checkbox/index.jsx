import { Checkbox as AriaCheckbox } from 'react-aria-components';
import { cx } from '../../primitives/cx.js';
import { useFieldProps } from '../../primitives/field-context.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Icon } from '../Icon/index.jsx';
import css from './Checkbox.css?dq';

/**
 * Checkbox. `label` (already translated) is the visible text and the accessible name; without it pass `aria-label`.
 * `onChange(checked)`. The whole row is the click target (at least `--dq-hit-min`).
 * @typedef {{ checked?: boolean, defaultChecked?: boolean, indeterminate?: boolean, onChange?: (checked: boolean) => void,
 *   label?: import('react').ReactNode, disabled?: boolean, readOnly?: boolean, invalid?: boolean, className?: string } & Record<string, any>} CheckboxProps
 * @param {CheckboxProps} props
 */
export function Checkbox({
  checked,
  defaultChecked,
  indeterminate,
  onChange,
  label,
  disabled,
  readOnly,
  invalid,
  className,
  ...rest
}) {
  useKitStyles('checkbox', css);
  const f = useFieldProps({ ...rest, invalid });
  return (
    <AriaCheckbox
      {...rest}
      id={f.id}
      aria-describedby={f.describedBy}
      isSelected={checked}
      defaultSelected={defaultChecked}
      isIndeterminate={indeterminate}
      onChange={onChange}
      isDisabled={disabled}
      isReadOnly={readOnly}
      isInvalid={f.invalid}
      isRequired={f.required}
      data-readonly={readOnly ? '' : undefined}
      className={cx('dq-check', className)}
    >
      {({ isIndeterminate }) => (
        <>
          <span className="dq-check__box" aria-hidden="true">
            <Icon name={isIndeterminate ? 'minus' : 'check'} size={12} />
          </span>
          {label != null && <span className="dq-check__label">{label}</span>}
        </>
      )}
    </AriaCheckbox>
  );
}
