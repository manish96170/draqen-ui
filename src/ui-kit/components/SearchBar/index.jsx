import { useId } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { useImeSafeEnter } from '../../ime/use-ime-safe-enter.js';
import { chainHandlers } from '../../primitives/chain.js';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Chip } from '../Chip/index.jsx';
import { Icon } from '../Icon/index.jsx';
import css from './SearchBar.css?dq';
import { useSearchSuggest } from './useSearchSuggest.js';

/** @param {{ id: string, s: ReturnType<typeof useSearchSuggest> }} props */
function SuggestionList({ id, s }) {
  const t = useT();
  const base = id.replace(/-list$/, '');
  return (
    <div
      id={id}
      role="listbox"
      aria-label={t('a11y.search.suggestions.aria')}
      className="dq-sbar__list"
    >
      {s.options.map((f, i) => (
        // biome-ignore lint/a11y/useFocusableInteractive: focus stays in the input (aria-activedescendant)
        // biome-ignore lint/a11y/useKeyWithClickEvents: the input handles Enter, Tab and arrows for these
        <div
          key={f.id}
          id={`${base}-opt-${i}`}
          role="option"
          aria-selected={i === s.active}
          className="dq-sbar__opt"
          data-active={i === s.active ? '' : undefined}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => s.pick(f)}
        >
          <span>{f.label}</span>
          {f.hint && <span className="dq-sbar__hint">{f.hint}</span>}
        </div>
      ))}
    </div>
  );
}

/**
 * Search input with inline filter chips. Typing `@` offers `fields` (`{ id, label, hint? }`); Enter, Tab or a
 * press picks one and calls `onAddChip(field)`. A real Enter (not the one that confirms an IME candidate) picks the
 * highlighted field, or else calls `onSubmit(value)`. Backspace in the empty input removes the last chip, and each
 * chip also has its own remove button. `label` and `placeholder` are already translated (defaults are `common.search.*`).
 * The suggestion list is in the page flow below the box, not a popover.
 * @typedef {{ value: string, onChange: (v: string) => void, chips?: { id: string, label: string }[],
 *   onRemoveChip?: (id: string) => void, fields?: import('./useSearchSuggest.js').SearchField[],
 *   onAddChip?: (f: import('./useSearchSuggest.js').SearchField) => void, onSubmit?: (v: string) => void,
 *   placeholder?: string, label?: string, id?: string, className?: string, inputRef?: import('react').Ref<HTMLInputElement> }} SearchBarProps
 * @param {SearchBarProps} props
 */
export function SearchBar({
  value,
  onChange,
  chips = [],
  onRemoveChip,
  fields = [],
  onAddChip,
  onSubmit,
  placeholder,
  label,
  id,
  className,
  inputRef,
}) {
  useKitStyles('searchbar', css);
  const t = useT();
  const gen = useId();
  const base = id ?? `dq-${gen}`;
  const s = useSearchSuggest({ value, fields, onChange, onAddChip: (f) => onAddChip?.(f) });
  const ime = useImeSafeEnter(() =>
    s.active >= 0 ? s.pick(s.options[s.active]) : onSubmit?.(value),
  );
  const onKeyDown = (/** @type {import('react').KeyboardEvent} */ e) =>
    s.onKey(e, { value, chips, onRemoveChip });
  const open = s.options.length > 0;
  return (
    <div className={cx('dq-sbar', className)}>
      <div className="dq-sbar__box">
        <Icon name="search" size={16} />
        {chips.map((c) => (
          <Chip key={c.id} tone="accent" label={c.label} onRemove={() => onRemoveChip?.(c.id)} />
        ))}
        <input
          ref={inputRef}
          id={base}
          type="text"
          className="dq-sbar__input"
          role="combobox"
          aria-label={label ?? t('common.search.field.label')}
          aria-expanded={open}
          aria-controls={`${base}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open ? `${base}-opt-${s.active}` : undefined}
          value={value}
          placeholder={placeholder ?? t('common.search.field.placeholder')}
          onChange={(e) => {
            onChange(e.target.value);
            s.reset();
          }}
          {...chainHandlers(ime, { onKeyDown })}
        />
      </div>
      {open && <SuggestionList id={`${base}-list`} s={s} />}
    </div>
  );
}
