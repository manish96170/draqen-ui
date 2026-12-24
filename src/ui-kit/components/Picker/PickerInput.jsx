import { useT } from '@/platform/i18n/react.js';
import { onPickerKey } from './keys.js';

/** The combobox input; focus stays here and the highlighted option is `aria-activedescendant`.
 * @param {{ label: string, placeholder?: string, listId: string, notesId: string, ime: any, s: any, ctx: any }} p */
export function PickerInput({ label, placeholder, listId, notesId, ime, s, ctx }) {
  const t = useT();
  return (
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
      aria-describedby={notesId}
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
  );
}
