import { useT } from '@/platform/i18n/react.js';
import { FormField, Icon, RadioGroup, Select, Switch } from '@/ui-kit';
import { usePref } from './use-pref.js';

export const INHERIT = 'inherit';

/** Lock icon plus words, so the state never depends on colour. `source` says who set the lock. @param {{ source?: string }} props */
function LockHint({ source }) {
  const t = useT();
  return (
    <span className="dq-prefs__lock">
      <Icon name="lock" size={14} />
      <span>{t('prefs.lock.reason.label', { source: source ?? 'other' })}</span>
    </span>
  );
}

/**
 * One preference: label, control, hint. A locked key is disabled and says why. With `nullable`, the option `inherit`
 * stands for `null` (follow the workspace default); `parse` turns an option id into the stored value.
 * @param {{ prefKey: string, label: string, hint?: string, kind: 'radio' | 'select' | 'switch',
 *   options?: { id: string, label: string }[], nullable?: boolean, parse?: (id: string) => unknown }} props
 */
export function PrefField({ prefKey, label, hint, kind, options = [], nullable, parse }) {
  const pref = usePref(prefKey);
  const note = pref.locked ? <LockHint source={pref.source} /> : hint;
  const stored = nullable ? (pref.own ?? INHERIT) : pref.value;
  const change = (/** @type {any} */ v) =>
    void pref.set(nullable && v === INHERIT ? null : (parse?.(v) ?? v));
  if (kind === 'switch')
    return (
      <div className="dq-prefs__switch">
        <Switch label={label} checked={stored === true} disabled={pref.locked} onChange={change} />
        {note ? <p className="dq-prefs__note">{note}</p> : null}
      </div>
    );
  const Control = kind === 'select' ? Select : RadioGroup;
  return (
    <FormField label={label} hint={note}>
      <Control
        options={options}
        value={String(stored ?? '')}
        disabled={pref.locked}
        onChange={change}
      />
    </FormField>
  );
}
