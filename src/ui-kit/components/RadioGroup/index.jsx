import { Label, Radio, RadioGroup as AriaRadioGroup } from 'react-aria-components';
import { cx } from '../../primitives/cx.js';
import { useFieldProps } from '../../primitives/field-context.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './RadioGroup.css?dq';

/**
 * Radio group: one tab stop, arrow keys move and select (mirrored in RTL). `options` are `{ id, label, disabled? }`
 * with translated labels; `onChange(id)`. The group is named by `label` (visible), `aria-label`, or the FormField
 * around it.
 * @typedef {{ options: { id: string, label: import('react').ReactNode, disabled?: boolean }[], value?: string,
 *   defaultValue?: string, onChange?: (id: string) => void, label?: import('react').ReactNode, name?: string,
 *   orientation?: 'vertical' | 'horizontal', disabled?: boolean, readOnly?: boolean, invalid?: boolean, className?: string } & Record<string, any>} RadioGroupProps
 * @param {RadioGroupProps} props
 */
export function RadioGroup({
  options,
  value,
  defaultValue,
  onChange,
  label,
  name,
  orientation = 'vertical',
  disabled,
  readOnly,
  invalid,
  className,
  ...rest
}) {
  useKitStyles('radiogroup', css);
  const f = useFieldProps({ ...rest, invalid });
  return (
    <AriaRadioGroup
      {...rest}
      aria-labelledby={label == null ? f.labelledBy : undefined}
      aria-describedby={f.describedBy}
      value={value}
      defaultValue={defaultValue}
      onChange={onChange}
      name={name}
      orientation={orientation}
      isDisabled={disabled}
      isReadOnly={readOnly}
      isInvalid={f.invalid}
      isRequired={f.required}
      className={cx('dq-radios', className)}
    >
      {label != null && <Label className="dq-radios__label">{label}</Label>}
      {options.map((o) => (
        <Radio key={o.id} value={o.id} isDisabled={o.disabled} className="dq-radio">
          <span className="dq-radio__dot" aria-hidden="true" />
          <span className="dq-radio__label">{o.label}</span>
        </Radio>
      ))}
    </AriaRadioGroup>
  );
}
