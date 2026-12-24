import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './Stack.css?dq';

/**
 * Layout primitive: a flex row or column with token gaps, so pages need no inline styles.
 * @typedef {{ dir?: 'row' | 'col', gap?: '1' | '2' | '3' | '4' | '5' | '6', wrap?: boolean,
 *   align?: 'start' | 'center' | 'end' | 'stretch', justify?: 'start' | 'between' | 'end', grow?: boolean,
 *   as?: any, className?: string, children?: import('react').ReactNode } & Record<string, any>} StackProps
 * @param {StackProps} props
 */
export function Stack({
  dir = 'row',
  gap = '3',
  wrap,
  align = 'center',
  justify = 'start',
  grow,
  as: As = 'div',
  className,
  children,
  ...rest
}) {
  useKitStyles('stack', css);
  return (
    <As
      {...rest}
      className={cx('dq-stack', grow && 'dq-stack--grow', wrap && 'dq-stack--wrap', className)}
      data-dir={dir}
      data-gap={gap}
      data-align={align}
      data-justify={justify}
    >
      {children}
    </As>
  );
}
