import { parseDate } from '@internationalized/date';
import { I18nProvider as AriaLocale } from 'react-aria-components';
import { useFormat, useT } from '@/platform/i18n/react.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Button } from '../Button/index.jsx';
import { Popover } from '../Popover/index.jsx';
import css from './DatePicker.css?dq';
import { MonthCalendar } from './MonthCalendar.jsx';

/** @param {string | null | undefined} iso */
function safeParse(iso) {
  try {
    return iso ? parseDate(iso) : null;
  } catch {
    return null;
  }
}

/**
 * Date field: a button showing the value in the formatting locale, opening a non-modal calendar popover.
 * `value` and `onChange` use ISO `yyyy-mm-dd` (a floating date, never zone-shifted); `onChange(null)` clears.
 * The calendar is React Aria's (arrows by day and week, Home/End, PageUp/PageDown by month, Shift+Page by year,
 * Enter or Space picks, Esc closes) and follows the locale's weeks, numerals and calendar. Pass `label` (translated)
 * to name the field; `min` and `max` are ISO bounds. Choosing a day commits and closes (no context change on focus).
 * @typedef {{ value?: string | null, onChange: (iso: string | null) => void, label: string, min?: string, max?: string,
 *   placeholder?: string, disabled?: boolean, trigger?: import('react').ReactNode }} DatePickerProps
 * @param {DatePickerProps} props
 */
export function DatePicker({ value, onChange, label, min, max, placeholder, disabled, trigger }) {
  useKitStyles('datepicker', css);
  const t = useT();
  const fmt = useFormat();
  const parsed = safeParse(value);
  const text = parsed
    ? fmt.dateOnly(parsed.toString())
    : (placeholder ?? t('common.date.set.label'));
  const field = trigger ?? (
    <Button
      icon="calendar"
      isDisabled={disabled}
      aria-label={`${label}: ${parsed ? text : t('common.date.none.label')}`}
    >
      {text}
    </Button>
  );
  return (
    <Popover trigger={field} label={label} className="dq-datepicker">
      {({ close }) => (
        <AriaLocale locale={fmt.locale}>
          <MonthCalendar
            label={label}
            value={parsed}
            min={safeParse(min)}
            max={safeParse(max)}
            onPick={(d) => {
              onChange(d.toString());
              close();
            }}
            onClear={() => {
              onChange(null);
              close();
            }}
          />
        </AriaLocale>
      )}
    </Popover>
  );
}
