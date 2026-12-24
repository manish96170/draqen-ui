import { useT } from '@/platform/i18n/react.js';
import { Chip } from '../Chip/index.jsx';

/**
 * Lock chip with an issue's security level. Render it only for people allowed to see the level. `name` is the level
 * name (already translated); `color` is the level's dot colour.
 * @param {{ name: string, color?: string, className?: string }} props
 */
export function SecurityLevelChip({ name, color, className }) {
  const t = useT();
  return (
    <Chip
      label={name}
      icon="lock"
      color={color}
      tone="warning"
      className={className}
      role="group"
      aria-label={t('a11y.security.level.aria', { name })}
    />
  );
}
