import { useId } from 'react';
import { Radio, RadioGroup } from 'react-aria-components';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Icon } from '../Icon/index.jsx';
import css from './VisibilitySwitch.css?dq';

/**
 * Segmented choice of who sees a comment or reply (`role="radiogroup"`, arrows move and select, mirrored in RTL).
 * Every option has an icon and a text, the selected one also a check mark and a thick border, and the hint of
 * the selected option sits below and is the group's description: the state never rests on colour alone.
 * `options` are `{ id, label, icon, hint }` with translated text.
 * @param {{ label: string, value: string, onChange: (id: string) => void,
 *   options: { id: string, label: string, icon: string, hint: string }[], disabled?: boolean }} props
 */
export function VisibilitySwitch({ label, value, onChange, options, disabled }) {
  useKitStyles('visibility-switch', css);
  const hintId = useId();
  const cur = options.find((o) => o.id === value);
  return (
    <div className="dq-vis" data-visibility={value}>
      <RadioGroup
        aria-label={label}
        aria-describedby={hintId}
        value={value}
        onChange={onChange}
        orientation="horizontal"
        isDisabled={disabled}
        className="dq-vis__group"
      >
        {options.map((o) => (
          <Radio key={o.id} value={o.id} className="dq-vis__opt">
            {({ isSelected }) => (
              <>
                <Icon name={o.icon} />
                <span>{o.label}</span>
                {isSelected && <Icon name="check" />}
              </>
            )}
          </Radio>
        ))}
      </RadioGroup>
      <p className="dq-vis__hint" id={hintId}>
        {cur && <Icon name={cur.icon} />}
        <span>{cur?.hint}</span>
      </p>
    </div>
  );
}
