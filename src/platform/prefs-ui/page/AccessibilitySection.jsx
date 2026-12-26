import { useT } from '@/platform/i18n/react.js';
import { PrefField } from './PrefField.jsx';

export default function AccessibilitySection() {
  const t = useT();
  return (
    <div className="dq-prefs__section">
      <p>{t('prefs.a11y.screen_reader.unavailable')}</p>
      <PrefField
        prefKey="reduce_motion"
        kind="switch"
        label={t('prefs.a11y.reduce_motion.label')}
      />
      <PrefField
        prefKey="high_contrast"
        kind="switch"
        label={t('prefs.high_contrast.label')}
        hint={t('prefs.high_contrast.hint')}
      />
      <PrefField
        prefKey="larger_targets"
        kind="switch"
        label={t('prefs.a11y.larger_targets.label')}
      />
      <PrefField
        prefKey="focus_ring"
        kind="radio"
        label={t('prefs.a11y.focus_ring.label')}
        options={[
          { id: 'default', label: t('prefs.a11y.focus_ring.default') },
          { id: 'strong', label: t('prefs.a11y.focus_ring.strong') },
        ]}
      />
    </div>
  );
}
