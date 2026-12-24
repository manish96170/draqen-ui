import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Popover } from '../Popover/index.jsx';
import css from './Picker.css?dq';
import { PickerBody } from './PickerBody.jsx';

/** Options past this are not rendered; the query narrows them (keeps the DOM small without a virtualiser). */
const DEFAULT_LIMIT = 100;

/**
 * Searchable single or multi picker in a non-modal popover (design-system 5.8). `trigger` is one React Aria
 * pressable (Button); `options` are `{ id, label, leading?, hint?, keywords?, disabled? }` with translated labels,
 * or `load(query, { signal })` returns them (debounced, aborted on the next keystroke). The search input keeps
 * focus (combobox, `aria-activedescendant`); Enter picks (multi stays open, Space toggles on an empty query,
 * Mod+Enter closes), Esc clears the query, then closes; arrows, Home/End and PageUp/PageDown move; a candidate
 * confirmed by an IME is never treated as a key. `value` is an id (single) or an id array (`multi`). At most
 * `limit` options are rendered, with a "type to narrow" note for the rest. `label` names the popover and list.
 * @typedef {{ trigger: import('react').ReactNode, label: string, options?: import('./usePickerOptions.js').PickerOption[],
 *   load?: (q: string, ctx: { signal: AbortSignal }) => Promise<import('./usePickerOptions.js').PickerOption[]>,
 *   value?: string | string[] | null, multi?: boolean, onChange: (v: any) => void, open?: boolean,
 *   onOpenChange?: (o: boolean) => void, placeholder?: string, limit?: number }} PickerProps
 * @param {PickerProps} props
 */
export function Picker({
  trigger,
  label,
  value,
  multi,
  onChange,
  open,
  onOpenChange,
  limit = DEFAULT_LIMIT,
  ...rest
}) {
  useKitStyles('picker', css);
  return (
    <Popover
      trigger={trigger}
      label={label}
      open={open}
      onOpenChange={onOpenChange}
      matchWidth
      className="dq-picker-pop"
    >
      {({ close }) => <PickerBody {...rest} {...{ label, value, multi, onChange, limit, close }} />}
    </Popover>
  );
}
