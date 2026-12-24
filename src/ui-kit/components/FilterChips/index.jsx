import { useEffect, useRef } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Button } from '../Button/index.jsx';
import { Chip } from '../Chip/index.jsx';
import css from './FilterChips.css?dq';

/**
 * Active filters as removable chips ("Status is Open, Done"). `filters` is [{ id, fieldLabel, opLabel, valueLabel }]
 * (all already translated). Removing a chip moves focus to the chip now in its place (or the previous one); when
 * the last one goes, focus is the caller's to place. "Clear all" shows from two filters up (`onClear`).
 * @param {{ filters: { id: string, fieldLabel: string, opLabel: string, valueLabel: string }[],
 *   onRemove: (id: string) => void, onClear?: () => void, className?: string }} props
 */
export function FilterChips({ filters, onRemove, onClear, className }) {
  useKitStyles('filter-chips', css);
  const t = useT();
  const list = useRef(/** @type {HTMLUListElement | null} */ (null));
  const at = useRef(-1);
  const count = useRef(filters.length);
  useEffect(() => {
    if (at.current >= 0 && filters.length < count.current) {
      const xs = list.current?.querySelectorAll('.dq-chip__x');
      /** @type {HTMLElement | undefined} */ (xs?.[Math.min(at.current, xs.length - 1)])?.focus();
    }
    at.current = -1;
    count.current = filters.length;
  }, [filters.length]);
  if (!filters.length) return null;
  return (
    <div className={cx('dq-fchips', className)}>
      <ul className="dq-fchips__list" ref={list} aria-label={t('a11y.filters.active.aria')}>
        {filters.map((f, i) => (
          <li key={f.id} className="dq-fchips__item">
            <Chip
              tone="accent"
              label={`${f.fieldLabel} ${f.opLabel} ${f.valueLabel}`}
              onRemove={() => {
                at.current = i;
                onRemove(f.id);
              }}
            />
          </li>
        ))}
      </ul>
      {onClear && filters.length > 1 && (
        <Button variant="ghost" size="sm" onPress={onClear}>
          {t('common.filters.clear.label')}
        </Button>
      )}
    </div>
  );
}
