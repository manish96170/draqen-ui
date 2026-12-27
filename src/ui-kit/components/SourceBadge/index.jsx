import { useT } from '@/platform/i18n/react.js';
import { Chip } from '../Chip/index.jsx';

/** Setting source, with a shape and text as well as colour. `from` is already translated. */
/** @param {{ source?: 'inherited' | 'overridden' | 'locked', from?: string, text?: string }} props */
export function SourceBadge({ source = 'inherited', from, text }) {
  const t = useT();
  const state = ['inherited', 'overridden', 'locked'].includes(source) ? source : 'locked';
  const icon = { inherited: 'chevronDown', overridden: 'pin', locked: 'lock' }[state];
  const tone = /** @type {'neutral' | 'accent' | 'warning'} */ (
    { inherited: 'neutral', overridden: 'accent', locked: 'warning' }[state]
  );
  const label = text ?? t('common.setting.source.label', { source: state });
  return (
    <Chip
      label={from ? t('common.setting.source_origin.label', { label, from }) : label}
      icon={icon}
      tone={tone}
    />
  );
}
