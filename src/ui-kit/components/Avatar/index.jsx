import { useState } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './Avatar.css?dq';

const hues = new Map();
/** Stable hue from an id; computed once per id. @param {string} s @returns {number} */
function hue(s) {
  let h = hues.get(s);
  if (h === undefined) {
    h = 0;
    for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360;
    hues.set(s, h);
  }
  return h;
}

/** First letter of the first two words (a CJK name keeps its first character). @param {string} name */
export const initials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => String.fromCodePoint(w.codePointAt(0) ?? 63))
    .join('')
    .toUpperCase();

/**
 * Avatar with an initials fallback. `decorative` hides it when the name is shown beside it.
 * @typedef {{ name?: string, id?: string, src?: string, size?: number, shape?: 'circle' | 'square',
 *   decorative?: boolean, className?: string }} AvatarProps
 * @param {AvatarProps} props
 */
export function Avatar({ name = '', id, src, size = 20, shape = 'circle', decorative, className }) {
  useKitStyles('avatar', css);
  const t = useT();
  const [failed, setFailed] = useState(/** @type {string | undefined} */ (undefined));
  const showImage = src && failed !== src;
  const label = name || t('common.state.unassigned.label');
  const style = {
    width: size,
    height: size,
    fontSize: Math.round(size * 0.45),
    background: name ? `oklch(0.5 0.13 ${hue(id || name)})` : undefined,
  };
  const a11y = decorative
    ? { 'aria-hidden': true }
    : { role: 'img', 'aria-label': t('a11y.avatar.aria', { name: label }) };
  return (
    <span
      className={cx('dq-avatar', className)}
      data-shape={shape}
      data-empty={name ? undefined : ''}
      {...a11y}
      style={style}
    >
      {showImage ? (
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(src)}
        />
      ) : (
        initials(name)
      )}
    </span>
  );
}
