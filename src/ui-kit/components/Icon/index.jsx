import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { cx } from '../../primitives/cx.js';
import css from './Icon.css?dq';
import { PATHS } from './paths.js';

/** Names of the built-in icons. */
export const ICON_NAMES = Object.keys(PATHS);

/**
 * Decorative by default; give `title` (already translated) to make it an image with a name.
 * @param {{ name: string, size?: number, title?: string, className?: string }} props
 */
export function Icon({ name, size = 16, title, className }) {
  useKitStyles('icon', css);
  const d = PATHS[/** @type {keyof typeof PATHS} */ (name)] ?? PATHS.dot;
  return (
    <svg
      className={cx('dq-icon', className)}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      {d.split('|').map((p) => (
        <path key={p} d={p} />
      ))}
    </svg>
  );
}
