// Lazy fallback chunk (loaded only where `Element.setHTML` is absent). Same allow-list as the native path.
import DOMPurify from 'dompurify';
import { allAttrs, getProfile } from './allowlist.js';

const URI = /^(?:(?:https?|mailto|tel):|[^a-z]|[a-z+.-]+(?:[^a-z+.:-]|$))/i;

/**
 * @param {string} html
 * @param {string} [profileName]
 * @returns {DocumentFragment}
 */
export function purify(html, profileName) {
  const profile = getProfile(profileName);
  const out = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: profile.tags,
    ALLOWED_ATTR: allAttrs(profile),
    ALLOWED_URI_REGEXP: URI,
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
    FORBID_TAGS: profile.drop,
    RETURN_DOM_FRAGMENT: true,
  });
  return /** @type {DocumentFragment} */ (/** @type {unknown} */ (out));
}
