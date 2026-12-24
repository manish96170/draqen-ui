import { Button as AriaButton } from 'react-aria-components';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './MiniRow.css?dq';

/**
 * Compact one-line row for widgets and small lists: leading visual, kicker (an id), title, meta, trailing node.
 * `onPress` makes the whole row one button (`active` sets `aria-current`); without it the row is plain text.
 * Keep `trailing` free of buttons when the row is pressable (no nested interactives).
 * @param {{ leading?: import('react').ReactNode, kicker?: string, title: import('react').ReactNode,
 *   meta?: import('react').ReactNode, trailing?: import('react').ReactNode, onPress?: () => void, active?: boolean,
 *   className?: string }} props
 */
export function MiniRow({ leading, kicker, title, meta, trailing, onPress, active, className }) {
  useKitStyles('mini-row', css);
  const body = (
    <>
      {leading && <span className="dq-mini__lead">{leading}</span>}
      {kicker && <span className="dq-mini__key">{kicker}</span>}
      <span className="dq-mini__title">{title}</span>
      {meta && <span className="dq-mini__meta">{meta}</span>}
      {trailing && <span className="dq-mini__trail">{trailing}</span>}
    </>
  );
  const cls = cx('dq-mini', className);
  return onPress ? (
    <AriaButton
      className={cls}
      onPress={onPress}
      data-active={active ? '' : undefined}
      aria-current={active ? 'true' : undefined}
    >
      {body}
    </AriaButton>
  ) : (
    <div className={cls} data-active={active ? '' : undefined}>
      {body}
    </div>
  );
}
