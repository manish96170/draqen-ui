import { useId } from 'react';
import { useImeSafeEnter } from '../../ime/use-ime-safe-enter.js';
import { PickerInput } from './PickerInput.jsx';
import { PickerList } from './PickerList.jsx';
import { PickerNotes } from './PickerNotes.jsx';
import { onPickerEnter } from './keys.js';
import { usePickerState } from './usePickerState.js';

/**
 * Search input (combobox) plus the option list. Focus stays in the input; the highlighted option is
 * `aria-activedescendant`. Remote `load` shows a busy note and an inline error note, never a blank list.
 * @param {{ label: string, placeholder?: string, multi?: boolean, close: () => void, onChange: (v: any) => void,
 *   limit: number, options?: any[], load?: any, value: any }} p
 */
export function PickerBody({ label, placeholder, ...state }) {
  const listId = useId();
  const notesId = `${listId}-notes`;
  const s = usePickerState(state);
  const ctx = { ...s, multi: state.multi, close: state.close, onChange: state.onChange };
  const ime = useImeSafeEnter((e) => onPickerEnter(e, ctx));
  return (
    <div className="dq-picker">
      <PickerInput {...{ label, placeholder, listId, notesId, ime }} s={s} ctx={ctx} />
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
      <PickerNotes
        id={notesId}
        shown={s.shown.length}
        more={s.more}
        loading={s.loading}
        failed={s.failed}
      />
    </div>
  );
}
