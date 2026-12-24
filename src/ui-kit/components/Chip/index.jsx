import { Button as AriaButton } from 'react-aria-components';
import { useT } from '@/platform/i18n/react.js';
import { Icon } from '../Icon/index.jsx';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './Chip.css?dq';

/**
 * Chip / badge. `label` is the text (already translated). `onClick` renders a button; `onRemove` adds a remove
 * button, and Backspace or Delete on a focused chip removes it too. `color` is a CSS colour for the dot.
 * @typedef {{ label: string, tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger', color?: string,
 *   icon?: string, onRemove?: () => void, onClick?: () => void, className?: string } & Record<string, any>} ChipProps
 * @param {ChipProps} props
 */
export function Chip({
  label,
  tone = 'neutral',
  color,
  icon,
  onRemove,
  onClick,
  className,
  ...rest
}) {
  useKitStyles('chip', css);
  const t = useT();
  const body = (
    <>
      {color && <span className="dq-chip__dot" style={{ background: color }} aria-hidden="true" />}
      {icon && <Icon name={icon} size={14} />}
      <span className="dq-chip__text">{label}</span>
    </>
  );
  const cls = cx('dq-chip', onClick && 'dq-chip--click', className);
  const onKeyDown = (/** @type {import('react').KeyboardEvent} */ e) => {
    if (onRemove && (e.key === 'Backspace' || e.key === 'Delete')) onRemove();
  };
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: only catches keys bubbling from the chip's own buttons
    <span className={cls} data-tone={tone} onKeyDown={onKeyDown} {...rest}>
      {onClick ? (
        <AriaButton className="dq-chip__main" onPress={onClick}>
          {body}
        </AriaButton>
      ) : (
        body
      )}
      {onRemove && (
        <AriaButton
          className="dq-chip__x"
          aria-label={t('a11y.chip.remove.aria', { label })}
          onPress={onRemove}
        >
          <Icon name="x" size={12} />
        </AriaButton>
      )}
    </span>
  );
}
