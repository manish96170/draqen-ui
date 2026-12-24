import { useFormat, useT } from '@/platform/i18n/react.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Avatar } from './index.jsx';
import css from './Avatar.css?dq';

/**
 * Overlapping avatars with a "+N" overflow chip. The group is named by the full list of names.
 * @param {{ people: { id: string, name: string, src?: string }[], max?: number, size?: number }} props
 */
export function AvatarStack({ people, max = 3, size = 20 }) {
  useKitStyles('avatar', css);
  const t = useT();
  const fmt = useFormat();
  const shown = people.slice(0, max);
  const extra = people.length - shown.length;
  const names = fmt.list(people.map((p) => p.name));
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would add form semantics to a name list
    <span
      className="dq-avatarstack"
      role="group"
      aria-label={t('a11y.avatar.stack.aria', { count: people.length, names })}
    >
      {shown.map((p) => (
        <Avatar key={p.id} {...p} size={size} decorative />
      ))}
      {extra > 0 && (
        <span
          className="dq-avatar dq-avatar--more"
          style={{ width: size, height: size }}
          aria-hidden="true"
        >
          {t('common.count.more.label', { count: extra })}
        </span>
      )}
    </span>
  );
}
