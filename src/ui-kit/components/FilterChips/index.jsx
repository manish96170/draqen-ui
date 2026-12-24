import { useEffect, useRef } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Button } from '../Button/index.jsx';
import { Chip } from '../Chip/index.jsx';
import css from './FilterChips.css?dq';

// Explicit roles: Safari drops list semantics from a list with `list-style: none`.
const LIST = { role: 'list' };
const ITEM = { role: 'listitem' };

/** Keeps focus on a living control after a removal. @param {number} n @param {string | { current: HTMLElement | null } | undefined} focusFallback */
function useFocusRestore(n, focusFallback) {
  const list = useRef(/** @type {HTMLUListElement | null} */ (null));
  const at = useRef(-1);
  const count = useRef(n);
  const pending = useRef(false);
  useEffect(() => {
    if (at.current >= 0 && n < count.current) {
      const xs = list.current?.querySelectorAll('.dq-chip__x');
      /** @type {HTMLElement | undefined} */ (xs?.[Math.min(at.current, xs.length - 1)])?.focus();
    }
    if (pending.current && n === 0 && count.current > 0 && focusFallback) {
      const el =
        typeof focusFallback === 'string'
          ? document.getElementById(focusFallback)
          : focusFallback.current;
      el?.focus();
    }
    pending.current = false;
    at.current = -1;
    count.current = n;
  }, [n, focusFallback]);
  return { list, at, pending };
}

/**
 * Active filters as removable chips ("Status is Open, Done"). `filters` is [{ id, fieldLabel, opLabel, valueLabel }]
 * (all already translated). Removing a chip moves focus to the chip now in its place (or the previous one); when
 * the last one goes (or after Clear all), focus moves to `focusFallback` (an element id or a ref), so it is
 * never lost with the removed button. "Clear all" shows from two filters up (`onClear`).
 * @param {{ filters: { id: string, fieldLabel: string, opLabel: string, valueLabel: string }[],
 *   onRemove: (id: string) => void, onClear?: () => void, className?: string,
 *   focusFallback?: string | { current: HTMLElement | null } }} props
 */
export function FilterChips({ filters, onRemove, onClear, className, focusFallback }) {
  useKitStyles('filter-chips', css);
  const t = useT();
  const { list, at, pending } = useFocusRestore(filters.length, focusFallback);
  if (!filters.length) return null;
  return (
    <div className={cx('dq-fchips', className)}>
      <ul
        className="dq-fchips__list"
        {...LIST}
        ref={list}
        aria-label={t('a11y.filters.active.aria')}
      >
        {filters.map((f, i) => (
          <li key={f.id} className="dq-fchips__item" {...ITEM}>
            <Chip
              tone="accent"
              label={`${f.fieldLabel} ${f.opLabel} ${f.valueLabel}`}
              onRemove={() => {
                at.current = i;
                pending.current = true;
                onRemove(f.id);
              }}
            />
          </li>
        ))}
      </ul>
      {onClear && filters.length > 1 && (
        <Button
          variant="ghost"
          size="sm"
          onPress={() => {
            pending.current = true;
            onClear();
          }}
        >
          {t('common.filters.clear.label')}
        </Button>
      )}
    </div>
  );
}
