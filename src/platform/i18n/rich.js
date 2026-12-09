// Rich text without HTML: messages carry only allowlisted tags (b, i, em, strong, br, a) and are turned
// into React elements. There is no dangerouslySetInnerHTML anywhere; unknown tags cannot reach this code
// because the parser rejects them. Links take their href from code, never from the message.
import { Fragment, createElement } from 'react';

/** @typedef {import('./icu-format.js').Part} Part */
/** @typedef {{ a?: { href?: string } }} TagProps */

/** @param {unknown} href @returns {string | null} the href when it is https, mailto or a plain relative URL */
export function safeHref(href) {
  if (typeof href !== 'string' || href.length === 0 || href.length > 2048) return null;
  if ([...href].some((c) => c <= ' ' || (c >= '\u007f' && c <= '\u009f') || c === '\\'))
    return null;
  if (/^(?:https:\/\/[^/]|mailto:[^/])/i.test(href)) return href;
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//')) return null;
  return href;
}

/** @param {Part[]} parts @param {TagProps | undefined} props @returns {import('react').ReactNode[]} */
function nodes(parts, props) {
  return parts.map((p, i) => {
    if (typeof p === 'string') return p;
    const kids = nodes(p.children, props);
    if (p.tag === 'br') return createElement('br', { key: i });
    if (p.tag !== 'a') return createElement(p.tag, { key: i }, ...kids);
    const href = safeHref(props?.a?.href);
    if (!href) return createElement(Fragment, { key: i }, ...kids);
    return createElement('a', { key: i, href, rel: 'noopener noreferrer' }, ...kids);
  });
}

/** @param {Part[]} parts @param {TagProps} [props] @returns {import('react').ReactNode} */
export const renderParts = (parts, props) => createElement(Fragment, null, ...nodes(parts, props));
