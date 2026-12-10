// One allow-list for every sanitize path (native Sanitizer API, DOMPurify, final enforcement pass).
// Source: ADR-007 (sanitisation amendment) and design-system 6.14: no scripts, no event handlers,
// no `style`, `javascript:` and `data:` URLs rejected, `rel="noopener noreferrer"` on links.

export const HTML_NS = 'http://www.w3.org/1999/xhtml';
export const SVG_NS = 'http://www.w3.org/2000/svg';

const INLINE = ['a', 'abbr', 'b', 'br', 'cite', 'code', 'del', 'em', 'i', 'ins', 'kbd', 'mark'];
INLINE.push('q', 's', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u');
const BLOCK = ['blockquote', 'details', 'div', 'figcaption', 'figure', 'h1', 'h2', 'h3', 'h4'];
BLOCK.push('h5', 'h6', 'hr', 'li', 'ol', 'p', 'pre', 'summary', 'ul', 'img');
const TABLE = ['caption', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr'];
const SVG_TAGS = ['svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon'];
SVG_TAGS.push('text', 'tspan', 'defs', 'marker', 'title', 'desc', 'lineargradient', 'stop');
SVG_TAGS.push('radialgradient', 'clippath');

const GLOBAL_ATTRS = ['class', 'title', 'lang', 'dir', 'role', 'aria-label', 'aria-hidden'];
const SVG_ATTRS = ['id', 'viewbox', 'width', 'height', 'd', 'fill', 'stroke', 'stroke-width'];
SVG_ATTRS.push(
  'transform',
  'x',
  'y',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'x1',
  'y1',
  'x2',
  'y2',
  'points',
);
SVG_ATTRS.push('text-anchor', 'dominant-baseline', 'marker-end', 'marker-start', 'clip-path');
SVG_ATTRS.push('markerwidth', 'markerheight', 'refx', 'refy', 'orient', 'offset', 'opacity');
SVG_ATTRS.push('stroke-dasharray', 'font-size', 'font-family', 'xmlns', 'preserveaspectratio');

/** @typedef {{ tags: string[], attrs: string[], perTag: Record<string, string[]>, ns: string, drop: string[] }} Profile */

// Elements removed together with their content; any other disallowed element is unwrapped.
const DROP = ['script', 'style', 'template', 'noscript', 'iframe', 'object', 'embed', 'math'];
DROP.push('svg', 'foreignobject', 'link', 'meta', 'base', 'form', 'textarea', 'select');

/** @type {Record<string, Profile>} */
export const PROFILES = {
  rich: {
    tags: [...INLINE, ...BLOCK, ...TABLE],
    attrs: GLOBAL_ATTRS,
    perTag: {
      a: ['href'],
      img: ['src', 'alt', 'width', 'height'],
      td: ['colspan', 'rowspan'],
      th: ['colspan', 'rowspan', 'scope'],
      ol: ['start'],
      time: ['datetime'],
    },
    ns: HTML_NS,
    drop: DROP,
  },
  inline: {
    tags: ['a', 'b', 'br', 'code', 'em', 'i', 'kbd', 's', 'span', 'strong', 'sub', 'sup', 'u'],
    attrs: ['class', 'lang', 'dir'],
    perTag: { a: ['href'] },
    ns: HTML_NS,
    drop: DROP,
  },
  svg: {
    tags: SVG_TAGS,
    attrs: [...GLOBAL_ATTRS, ...SVG_ATTRS],
    perTag: {},
    ns: SVG_NS,
    drop: DROP.filter((t) => t !== 'svg'),
  },
};

export const DEFAULT_PROFILE = 'rich';

const SCHEMES = {
  href: ['http:', 'https:', 'mailto:', 'tel:'],
  src: ['http:', 'https:'],
};
const BASE = 'https://sanitize.invalid/';

/**
 * Scheme allow-list for href and src values. Relative URLs and fragments pass; `javascript:`,
 * `data:`, `vbscript:`, `blob:`, `file:` and every other scheme fail. The URL parser sees the
 * value the way a browser does (tabs, newlines and leading control characters are stripped).
 * @param {string} name attribute name (lowercase)
 * @param {string} value
 */
export function isSafeUrl(name, value) {
  try {
    const u = new URL(value, BASE);
    return SCHEMES[/** @type {'href'|'src'} */ (name)].includes(u.protocol);
  } catch {
    return false;
  }
}

/**
 * SVG paint and reference attributes may only point at a fragment of the same document.
 * @param {string} value
 */
export function isSafeSvgValue(value) {
  return !/url\(|javascript:|data:|expression\(|@import/i.test(
    value.replace(/url\(\s*#[\w-]+\s*\)/gi, ''),
  );
}

/**
 * @param {Profile} profile
 * @param {string} tag lowercase local name
 * @param {string} attr lowercase attribute name
 */
export function attrAllowed(profile, tag, attr) {
  return profile.attrs.includes(attr) || (profile.perTag[tag] ?? []).includes(attr);
}

/** @param {string} name */
export function getProfile(name = DEFAULT_PROFILE) {
  const profile = PROFILES[name];
  if (!profile) throw new Error(`sanitize: unknown profile "${name}"`);
  return profile;
}

/**
 * Every attribute name the profile allows on any element, without duplicates.
 * @param {Profile} profile
 */
export function allAttrs(profile) {
  return [...new Set([...profile.attrs, ...Object.values(profile.perTag).flat()])];
}
