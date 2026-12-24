import { useT } from '@/platform/i18n/react.js';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Icon } from '../Icon/index.jsx';
import { IconButton } from '../IconButton/index.jsx';
import css from './Banner.css?dq';

const ICON = {
  neutral: 'info',
  info: 'info',
  success: 'check',
  warning: 'warning',
  danger: 'warning',
};

/**
 * Inline banner: icon, text and optional actions; the tone never carries the meaning alone. Only `danger` is
 * `role="alert"` (announced at once; design-system 5.31), the others `role="status"`; pass `role="alert"` for a blocking warning. `actions` is a node (Buttons).
 * `onDismiss` adds a close button (leave it out for banners that must stay, such as impersonation).
 * @typedef {{ tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger', title?: string, icon?: string,
 *   actions?: import('react').ReactNode, onDismiss?: () => void, dismissLabel?: string, role?: 'status' | 'alert',
 *   className?: string, children?: import('react').ReactNode }} BannerProps
 * @param {BannerProps} props
 */
export function Banner({
  tone = 'info',
  title,
  icon,
  actions,
  onDismiss,
  dismissLabel,
  role,
  className,
  children,
}) {
  useKitStyles('banner', css);
  const t = useT();
  const urgent = tone === 'danger';
  return (
    <div
      className={cx('dq-banner', className)}
      data-tone={tone}
      role={role ?? (urgent ? 'alert' : 'status')}
    >
      <span className="dq-banner__icon">
        <Icon name={icon ?? ICON[tone]} />
      </span>
      <div className="dq-banner__body">
        {title && <strong className="dq-banner__title">{title}</strong>}
        {children}
      </div>
      {actions && <div className="dq-banner__actions">{actions}</div>}
      {onDismiss && (
        <IconButton
          icon="x"
          size="sm"
          tooltip={false}
          label={dismissLabel ?? t('a11y.banner.dismiss.aria')}
          onPress={onDismiss}
        />
      )}
    </div>
  );
}
