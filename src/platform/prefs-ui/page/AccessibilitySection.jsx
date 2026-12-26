import { useT } from '@/platform/i18n/react.js';
import { PrefField } from './PrefField.jsx';

export default function AccessibilitySection() {
  const t = useT();
  return (
    <div className="dq-prefs__section">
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
    </div>
  );
}
