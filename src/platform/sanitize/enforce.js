// Final enforcement pass: runs on the output of BOTH sanitize paths (native setHTML, DOMPurify) so
// they end in the same tree. Works on a detached, inert fragment; nothing here executes content.
import { SVG_NS, attrAllowed, getProfile, isSafeSvgValue, isSafeUrl } from './allowlist.js';

const URL_ATTRS = ['href', 'src'];

/** @param {Element} el @param {import('./allowlist.js').Profile} profile */
function cleanAttrs(el, profile) {
  const tag = el.localName.toLowerCase();
  for (const attr of [...el.attributes]) {
    const name = attr.name.toLowerCase();
    const ok =
      attr.namespaceURI === null &&
      attrAllowed(profile, tag, name) &&
      (!URL_ATTRS.includes(name) || isSafeUrl(name, attr.value)) &&
      (profile.ns !== SVG_NS || isSafeSvgValue(attr.value));
    if (!ok) el.removeAttribute(attr.name);
  }
  if (tag === 'a' && el.hasAttribute('href')) el.setAttribute('rel', 'noopener noreferrer');
}

/** @param {Element} el @param {import('./allowlist.js').Profile} profile */
function verdict(el, profile) {
  const tag = el.localName.toLowerCase();
  if (profile.drop.includes(tag)) return 'drop';
  if (el.namespaceURI !== profile.ns) return 'drop';
  return profile.tags.includes(tag) ? 'keep' : 'unwrap';
}

/**
 * Removes everything the profile does not allow. Disallowed elements are unwrapped (children kept)
 * unless they are in the profile's drop list (removed with content); foreign-namespace elements,
 * comments and processing instructions are removed.
 * @param {DocumentFragment} fragment
 * @param {string} [profileName]
 */
export function enforce(fragment, profileName) {
  const profile = getProfile(profileName);
  const doc = fragment.ownerDocument;
  const walker = doc.createTreeWalker(fragment, NodeFilter.SHOW_ALL);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    if (!fragment.contains(node)) continue;
    if (node.nodeType === 3) continue;
    if (node.nodeType !== 1) {
      node.parentNode?.removeChild(node);
      continue;
    }
    const el = /** @type {Element} */ (node);
    const v = verdict(el, profile);
    if (v === 'drop') el.remove();
    else if (v === 'unwrap') el.replaceWith(...el.childNodes);
    else cleanAttrs(el, profile);
  }
  return fragment;
}
