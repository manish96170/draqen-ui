import { Switch as AriaSwitch } from 'react-aria-components';
import { cx } from '../../primitives/cx.js';
import { withDomAttrs } from '../../primitives/dom-attrs.js';
import { useFieldProps } from '../../primitives/field-context.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './Switch.css?dq';

/**
 * On/off switch (`role="switch"`) for settings that apply at once. `label` (already translated) is the visible text
 * and the accessible name; without it pass `aria-label`. `onChange(checked)`. State is shown by the thumb position
 * as well as colour.
 * @typedef {{ checked?: boolean, defaultChecked?: boolean, onChange?: (checked: boolean) => void,
 *   label?: import('react').ReactNode, disabled?: boolean, readOnly?: boolean, className?: string } & Record<string, any>} SwitchProps
 * @param {SwitchProps} props
 */
export function Switch({
  checked,
  defaultChecked,
  onChange,
  label,
  disabled,
  readOnly,
  className,
  ...rest
}) {
  useKitStyles('switch', css);
  const f = useFieldProps({ ...rest, invalid: rest.invalid });
  return (
    <AriaSwitch
      {...rest}
      id={f.id}
      aria-describedby={f.describedBy}
      isSelected={checked}
      defaultSelected={defaultChecked}
      onChange={onChange}
      isDisabled={disabled}
      isReadOnly={readOnly}
      inputRef={withDomAttrs(
        {
          'aria-required': f.required ? 'true' : undefined,
          'aria-invalid': f.invalid ? 'true' : undefined,
        },
        rest.inputRef,
      )}
      data-readonly={readOnly ? '' : undefined}
      className={cx('dq-switch', className)}
    >
      <span className="dq-switch__track" aria-hidden="true">
        <span className="dq-switch__thumb" />
      </span>
      {label != null && <span className="dq-switch__label">{label}</span>}
    </AriaSwitch>
  );
}
