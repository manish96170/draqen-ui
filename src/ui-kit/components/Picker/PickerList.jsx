import { useEffect, useRef } from 'react';
import { Icon } from '../Icon/index.jsx';

/**
 * The listbox: real `option` rows the combobox input points at with aria-activedescendant. Focus stays in the
 * input, so the highlight is a separate ring from the selected fill and check.
 * @param {{ id: string, shown: import('./usePickerOptions.js').PickerOption[], active: number, selected: Set<string>,
 *   multi?: boolean, busy?: boolean, label: string, setActiveId: (id: string) => void, pick: (o: any) => void }} p
 */
export function PickerList({ id, shown, active, selected, multi, busy, label, setActiveId, pick }) {
  const ref = useRef(/** @type {HTMLDivElement | null} */ (null));
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-run whenever the highlight moves
  useEffect(() => {
    ref.current
      ?.querySelector('[data-active]')
      ?.scrollIntoView?.({ block: 'nearest', behavior: 'instant' });
  }, [active]);
  return (
    <div
      ref={ref}
      id={id}
      role="listbox"
      aria-label={label}
      aria-multiselectable={multi || undefined}
      aria-busy={busy || undefined}
      className="dq-picker__list"
    >
      {shown.map((o, i) => {
        const on = selected.has(o.id);
        return (
          // biome-ignore lint/a11y/useKeyWithClickEvents: the combobox input owns the keyboard (aria-activedescendant)
          // biome-ignore lint/a11y/useFocusableInteractive: options are never focused; the input points at them
          <div
            key={o.id}
            id={`${id}-${i}`}
            role="option"
            aria-selected={on}
            aria-disabled={o.disabled || undefined}
            data-active={i === active ? '' : undefined}
            data-selected={on ? '' : undefined}
            className="dq-picker__option"
            onMouseMove={() => !o.disabled && i !== active && setActiveId(o.id)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => pick(o)}
          >
            {multi && (
              <span className="dq-picker__box" aria-hidden="true">
                <Icon name="check" size={12} />
              </span>
            )}
            {o.leading}
            <span className="dq-picker__label">{o.label}</span>
            {o.hint && <span className="dq-picker__hint">{o.hint}</span>}
            {!multi && <Icon name="check" size={14} className="dq-picker__check" />}
          </div>
        );
      })}
    </div>
  );
}
