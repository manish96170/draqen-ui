import { useId, useMemo } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { cx } from '../../primitives/cx.js';
import { FieldContext } from '../../primitives/field-context.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Icon } from '../Icon/index.jsx';
import css from './FormField.css?dq';

/**
 * Label, one control, hint and error. The control (Input, Textarea, Select, Checkbox, RadioGroup, Switch) picks up
 * the id, `aria-describedby`, invalid and required state from here. The hint and error live in one polite live
 * region that is always mounted, so a new error is announced; the error is not colour only (icon and text).
 * `label`, `hint`, `error` are already translated. `optional` shows the "Optional" suffix.
 * @param {{ label: import('react').ReactNode, hint?: import('react').ReactNode, error?: import('react').ReactNode,
 *   required?: boolean, optional?: boolean, className?: string, children: import('react').ReactNode }} props
 */
export function FormField({ label, hint, error, required, optional, className, children }) {
  useKitStyles('formfield', css);
  const t = useT();
  const id = useId();
  const [labelId, hintId, errorId] = [`${id}-l`, `${id}-h`, `${id}-e`];
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined;
  const ctx = useMemo(
    () => ({ id, labelId, describedBy, invalid: !!error, required }),
    [id, labelId, describedBy, error, required],
  );
  return (
    <div className={cx('dq-field', className)}>
      <label id={labelId} htmlFor={id} className="dq-field__label">
        {label}
        {required && (
          <span className="dq-field__mark" aria-hidden="true">
            {' *'}
          </span>
        )}
        {optional && !required && (
          <span className="dq-field__optional">{` (${t('common.field.optional.label')})`}</span>
        )}
      </label>
      <FieldContext.Provider value={ctx}>{children}</FieldContext.Provider>
      <div className="dq-field__notes" aria-live="polite">
        {hint && (
          <p id={hintId} className="dq-field__hint">
            {hint}
          </p>
        )}
        {error && (
          <p id={errorId} className="dq-field__error">
            <Icon name="warning" size={14} />
            <span>{error}</span>
          </p>
        )}
      </div>
    </div>
  );
}
