import { useT } from '@/platform/i18n/react.js';
import { pickerLocales } from '@/platform/i18n/locale-set.js';
import { INHERIT, PrefField } from './PrefField.jsx';
import { usePref } from './use-pref.js';

export default function TranslationSection() {
  const t = useT();
  const own = usePref('translate_to').own;
  const languages = pickerLocales().map(({ code, nativeName }) => ({
    id: code,
    label: nativeName,
  }));
  const missing = typeof own === 'string' && !languages.some((l) => l.id === own);
  // i18n-key: prefs.translation.target.hint, prefs.translation.target.empty
  const targetHint = t(
    languages.length ? 'prefs.translation.target.hint' : 'prefs.translation.target.empty',
  );
  return (
    <div className="dq-prefs__section">
      <p>{t('prefs.translation.pending.hint')}</p>
      <PrefField
        prefKey="translate_mode"
        kind="radio"
        label={t('prefs.translation.mode.label')}
        options={[
          { id: 'off', label: t('prefs.translation.mode.off') },
          { id: 'on_demand', label: t('prefs.translation.mode.on_demand') },
          { id: 'auto', label: t('prefs.translation.mode.auto') },
        ]}
      />
      <PrefField
        prefKey="translate_to"
        kind="select"
        nullable
        label={t('prefs.translation.target.label')}
        hint={targetHint}
        disabled={!languages.length}
        options={[
          { id: INHERIT, label: t('prefs.option.inherit.label') },
          ...(missing
            ? [
                {
                  id: own,
                  label: t('prefs.translation.target.unavailable', { code: own }),
                  disabled: true,
                },
              ]
            : []),
          ...languages,
        ]}
      />
      <PrefField
        prefKey="show_original"
        kind="switch"
        label={t('prefs.translation.show_original.label')}
      />
    </div>
  );
}
