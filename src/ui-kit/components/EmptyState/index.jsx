import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Icon } from '../Icon/index.jsx';
import css from './EmptyState.css?dq';

const ROLE = { error: 'alert', locked: 'status' };
const ICON = { neutral: 'inbox', info: 'info', error: 'warning', locked: 'lock' };

/**
 * What a place is, why it is empty and what to do next (`title`, `description` and `action`, a node holding the
 * Button). `tone="error"` is `role="alert"` (a failed load), `locked` is `role="status"` (no permission: say what is
 * hidden, never "empty"); the other tones have no live role, so a region that simply is empty is not announced.
 * `compact` fits a list or widget; `as` sets the heading level (default `h3`).
 * @typedef {{ title: string, description?: string, icon?: string, tone?: 'neutral' | 'info' | 'error' | 'locked',
 *   compact?: boolean, as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6', code?: string,
 *   action?: import('react').ReactNode, className?: string }} EmptyStateProps
 * @param {EmptyStateProps} props
 */
export function EmptyState({
  title,
  description,
  icon,
  tone = 'neutral',
  compact,
  as: Heading = 'h3',
  code,
  action,
  className,
}) {
  useKitStyles('emptystate', css);
  return (
    <div
      className={cx('dq-empty', className)}
      data-tone={tone}
      data-compact={compact ? '' : undefined}
      role={ROLE[/** @type {keyof typeof ROLE} */ (tone)]}
    >
      <span className="dq-empty__icon">
        <Icon name={icon ?? ICON[tone]} size={compact ? 20 : 24} />
      </span>
      <Heading className="dq-empty__title">{title}</Heading>
      {description && <p className="dq-empty__desc">{description}</p>}
      {code && <p className="dq-empty__code">{code}</p>}
      {action && <div className="dq-empty__action">{action}</div>}
    </div>
  );
}
