import { Button as AriaButton } from 'react-aria-components';
import { Icon } from '../Icon/index.jsx';
import { Tooltip } from '../Tooltip/index.jsx';
import { cx } from '../../primitives/cx.js';
import { withDomAttrs } from '../../primitives/dom-attrs.js';
import { shortcutAria } from '../../primitives/shortcut.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './IconButton.css?dq';

/**
 * Icon-only button. `label` is required: it is the accessible name and the tooltip text (already translated).
 * @typedef {{ icon: string, label: string, shortcut?: string, variant?: 'ghost' | 'secondary' | 'primary' | 'danger',
 *   size?: 'sm' | 'md', pressed?: boolean, tooltip?: boolean, className?: string } & Record<string, any>} IconButtonProps
 * @param {IconButtonProps} props
 */
export function IconButton({
  icon,
  label,
  shortcut,
  variant = 'ghost',
  size = 'md',
  pressed,
  tooltip = true,
  className,
  type = 'button',
  ref,
  ...rest
}) {
  useKitStyles('iconbutton', css);
  const button = (
    <AriaButton
      type={type}
      {...rest}
      aria-label={label}
      aria-pressed={pressed}
      ref={withDomAttrs({ 'aria-keyshortcuts': shortcutAria(shortcut) }, ref)}
      data-variant={variant}
      data-size={size}
      className={cx('dq-iconbutton', className)}
    >
      <Icon name={icon} />
    </AriaButton>
  );
  return tooltip ? (
    <Tooltip content={label} shortcut={shortcut}>
      {button}
    </Tooltip>
  ) : (
    button
  );
}
