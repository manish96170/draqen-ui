import { Button as AriaButton } from 'react-aria-components';
import { Icon } from '../Icon/index.jsx';
import { Kbd } from '../Kbd/index.jsx';
import { cx } from '../../primitives/cx.js';
import { withDomAttrs } from '../../primitives/dom-attrs.js';
import { shortcutAria } from '../../primitives/shortcut.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './Button.css?dq';

/**
 * Text button. Icon-only buttons are IconButton. `loading` keeps the label and width, ignores presses and sets
 * `aria-busy`. `shortcut` is a display hint (and `aria-keyshortcuts`); the binding lives in the keymap.
 * @typedef {{ variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'link', size?: 'sm' | 'md' | 'lg',
 *   icon?: string, iconEnd?: string, loading?: boolean, shortcut?: string, fullWidth?: boolean,
 *   pressed?: boolean, className?: string, children?: import('react').ReactNode } & Record<string, any>} ButtonProps
 * @param {ButtonProps} props
 */
export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  iconEnd,
  loading,
  shortcut,
  fullWidth,
  pressed,
  className,
  children,
  type = 'button',
  ref,
  ...rest
}) {
  useKitStyles('button', css);
  return (
    <AriaButton
      type={type}
      {...rest}
      ref={withDomAttrs(
        { 'aria-busy': loading ? 'true' : undefined, 'aria-keyshortcuts': shortcutAria(shortcut) },
        ref,
      )}
      isPending={loading || undefined}
      aria-pressed={pressed}
      data-variant={variant}
      data-size={size}
      className={cx('dq-button', fullWidth && 'dq-button--full', className)}
    >
      {loading && <span className="dq-button__spin" aria-hidden="true" />}
      {!loading && icon && <Icon name={icon} />}
      {children != null && <span className="dq-button__label">{children}</span>}
      {iconEnd && <Icon name={iconEnd} />}
      {shortcut && <Kbd keys={shortcut} decorative />}
    </AriaButton>
  );
}
