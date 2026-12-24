import { useId } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { useImeSafeEnter } from '../../ime/use-ime-safe-enter.js';
import { PickerList } from './PickerList.jsx';
import { PickerNotes } from './PickerNotes.jsx';
import { onPickerEnter, onPickerKey } from './keys.js';
import { usePickerState } from './usePickerState.js';

/**
 * Search input (combobox) plus the option list. Focus stays in the input; the highlighted option is
 * `aria-activedescendant`. Remote `load` shows a busy note and an inline error note, never a blank list.
 * @param {{ label: string, placeholder?: string, multi?: boolean, close: () => void, onChange: (v: any) => void,
 *   limit: number, options?: any[], load?: any, value: any }} p
 */
export function PickerBody({ label, placeholder, ...state }) {
  const t = useT();
  const listId = useId();
  const s = usePickerState(state);
  const ctx = { ...s, multi: state.multi, close: state.close, onChange: state.onChange };
  const ime = useImeSafeEnter((e) => onPickerEnter(e, ctx));
  return (
    <div className="dq-picker">
      <input
        {...ime}
        className="dq-picker__search"
        type="text"
        role="combobox"
        aria-expanded="true"
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={s.shown[s.active] ? `${listId}-${s.active}` : undefined}
        aria-label={label}
        placeholder={placeholder ?? t('common.search.field.placeholder')}
        autoComplete="off"
        spellCheck={false}
        value={s.query}
        onChange={(e) => s.setQuery(e.target.value)}
        onKeyDown={(e) => {
          ime.onKeyDown(e);
          onPickerKey(e, ctx);
        }}
      />
      <PickerList
        id={listId}
        label={label}
        shown={s.shown}
        active={s.active}
        selected={s.selected}
        multi={state.multi}
        busy={s.loading}
        setActiveId={s.setActiveId}
        pick={s.pick}
      />
      <PickerNotes shown={s.shown.length} more={s.more} loading={s.loading} failed={s.failed} />
    </div>
  );
}
