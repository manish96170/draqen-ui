import {
  Button,
  ListBox,
  ListBoxItem,
  Popover,
  Select as AriaSelect,
  SelectValue,
} from 'react-aria-components';
import { useT } from '@/platform/i18n/react.js';
import { cx } from '../../primitives/cx.js';
import { useFieldProps } from '../../primitives/field-context.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Icon } from '../Icon/index.jsx';
import css from '../Input/Input.css?dq';
import selectCss from './Select.css?dq';

/**
 * Single-choice select on React Aria: typeahead on the trigger and in the list, arrow keys, Home/End, Esc. The list
 * opens in the app's layer root. `options` are `{ id, label, textValue?, disabled? }` with translated labels
 * (`textValue` is what typeahead matches when `label` is not a string); `onChange(id)`. Name it with a FormField,
 * `aria-label` or `aria-labelledby`.
 * @typedef {{ options: { id: string, label: import('react').ReactNode, textValue?: string, disabled?: boolean }[],
 *   value?: string | null, defaultValue?: string, onChange?: (id: string) => void, placeholder?: string,
 *   disabled?: boolean, invalid?: boolean, name?: string, className?: string } & Record<string, any>} SelectProps
 * @param {SelectProps} props
 */
export function Select({
  options,
  value,
  defaultValue,
  onChange,
  placeholder,
  disabled,
  invalid,
  name,
  className,
  ...rest
}) {
  useKitStyles('input', css);
  useKitStyles('select', selectCss);
  const t = useT();
  const f = useFieldProps({ ...rest, invalid });
  const { 'aria-label': ariaLabel } = rest;
  return (
    <AriaSelect
      id={f.id}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel ? undefined : (rest['aria-labelledby'] ?? f.labelledBy)}
      aria-describedby={f.describedBy}
      selectedKey={value}
      defaultSelectedKey={defaultValue}
      onSelectionChange={(k) => onChange?.(String(k))}
      placeholder={placeholder ?? t('common.field.select.placeholder')}
      isDisabled={disabled}
      isInvalid={f.invalid}
      isRequired={f.required}
      name={name}
      className={cx('dq-select', className)}
    >
      <Button className="dq-select__trigger" data-invalid={f.invalid ? '' : undefined}>
        <SelectValue className="dq-select__value" />
        <Icon name="chevronDown" size={14} />
      </Button>
      <Popover className="dq-select__popover" offset={4}>
        <ListBox className="dq-select__list">
          {options.map((o) => (
            <ListBoxItem
              key={o.id}
              id={o.id}
              textValue={o.textValue ?? (typeof o.label === 'string' ? o.label : o.id)}
              isDisabled={o.disabled}
              className="dq-select__option"
            >
              <span>{o.label}</span>
              <Icon name="check" size={14} />
            </ListBoxItem>
          ))}
        </ListBox>
      </Popover>
    </AriaSelect>
  );
}
