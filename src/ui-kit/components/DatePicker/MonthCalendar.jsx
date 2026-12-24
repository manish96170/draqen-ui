import { getLocalTimeZone, today } from '@internationalized/date';
import {
  Button as AriaButton,
  Calendar,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  Heading,
} from 'react-aria-components';
import { useT } from '@/platform/i18n/react.js';
import { Button } from '../Button/index.jsx';
import { Icon } from '../Icon/index.jsx';

/**
 * @param {{ label: string, value: import('@internationalized/date').CalendarDate | null,
 *   min: import('@internationalized/date').CalendarDate | null, max: import('@internationalized/date').CalendarDate | null,
 *   onPick: (d: import('@internationalized/date').CalendarDate) => void, onClear: () => void }} p
 */
export function MonthCalendar({ label, value, min, max, onPick, onClear }) {
  const t = useT();
  return (
    <div className="dq-cal">
      <Calendar
        aria-label={label}
        value={value}
        defaultFocusedValue={value ?? today(getLocalTimeZone())}
        minValue={min ?? undefined}
        maxValue={max ?? undefined}
        onChange={(d) => onPick(/** @type {any} */ (d))}
        autoFocus
        className="dq-cal__cal"
      >
        <header className="dq-cal__head">
          <AriaButton slot="previous" className="dq-cal__nav">
            <Icon name="chevronLeft" size={14} />
          </AriaButton>
          <Heading className="dq-cal__title" />
          <AriaButton slot="next" className="dq-cal__nav">
            <Icon name="chevronRight" size={14} />
          </AriaButton>
        </header>
        <CalendarGrid className="dq-cal__grid">
          <CalendarGridHeader>
            {(d) => <CalendarHeaderCell className="dq-cal__dow">{d}</CalendarHeaderCell>}
          </CalendarGridHeader>
          <CalendarGridBody>
            {(date) => <CalendarCell date={date} className="dq-cal__day" />}
          </CalendarGridBody>
        </CalendarGrid>
      </Calendar>
      {value && (
        <Button variant="ghost" size="sm" onPress={onClear}>
          {t('common.date.clear.label')}
        </Button>
      )}
    </div>
  );
}
