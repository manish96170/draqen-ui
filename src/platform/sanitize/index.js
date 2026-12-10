// The single place that inserts HTML into the UI (ADR-007, design-system 6.14, F26-U42). Lazy only:
// never import this from the boot path. Native `Element.setHTML` (Sanitizer API) where it exists,
// otherwise a lazy DOMPurify chunk with the same allow-list; both end in the same enforcement pass.
import { HTML_NS, allAttrs, getProfile } from './allowlist.js';
import { enforce } from './enforce.js';

/** @typedef {{ profile?: 'rich' | 'inline' | 'svg', native?: boolean }} SanitizeOptions */

/** @type {Promise<typeof import('./dompurify-lazy.js')> | undefined} */
let fallback;
/** @type {any} */
let policy;

/** True when the browser ships `Element.setHTML` (Chromium, Firefox 148+; Safari uses DOMPurify). */
export function hasNativeSanitizer() {
  return typeof Element !== 'undefined' && 'setHTML' in Element.prototype;
}

/**
 * Null when the browser rejects the config; the caller then uses DOMPurify so both paths keep one allow-list
 * (the browser default sanitizer is stricter and would diverge).
 * @param {string} html @param {string} [profile]
 */
function viaNative(html, profile) {
  const p = getProfile(profile);
  const host = /** @type {any} */ (document.createElement('div'));
  try {
    // The custom config names HTML elements only; SVG takes the browser default, `enforce` trims it.
    if (p.ns === HTML_NS)
      host.setHTML(html, { sanitizer: { elements: p.tags, attributes: allAttrs(p) } });
    else host.setHTML(html);
  } catch {
    return null;
  }
  const fragment = document.createDocumentFragment();
  fragment.append(...host.childNodes);
  return fragment;
}

/** @param {string} html @param {string} [profile] */
async function viaDomPurify(html, profile) {
  fallback ??= import('./dompurify-lazy.js');
  const { purify } = await fallback;
  return document.importNode(purify(html, profile), true);
}

/**
 * Sanitises an HTML string into an inert fragment (no script ran, nothing was fetched).
 * @param {string} html
 * @param {SanitizeOptions} [options] `native: false` forces the DOMPurify path (tests, parity)
 * @returns {Promise<DocumentFragment>}
 */
export async function sanitizeFragment(html, { profile, native = true } = {}) {
  const input = String(html ?? '');
  const useNative = native && hasNativeSanitizer();
  const fragment = (useNative && viaNative(input, profile)) || (await viaDomPurify(input, profile));
  return enforce(fragment, profile);
}

/** @param {DocumentFragment} fragment */
function serialize(fragment) {
  const inert = document.implementation.createHTMLDocument('');
  const box = inert.createElement('div');
  box.append(inert.importNode(fragment, true));
  return box.innerHTML;
}

/**
 * Sanitised HTML as a string. Fails closed: when the string would not survive a second parse
 * unchanged (mutation XSS), the result is an empty string. Prefer {@link setSanitizedHtml}.
 * @param {string} html
 * @param {SanitizeOptions} [options]
 * @returns {Promise<string>}
 */
export async function sanitizeHtml(html, options = {}) {
  const first = serialize(await sanitizeFragment(html, options));
  const again = serialize(await sanitizeFragment(first, options));
  return first === again ? first : '';
}

/**
 * Replaces the children of `el` with sanitised nodes (no reparse, so no mutation XSS).
 * @param {Element | ShadowRoot} el
 * @param {string} html
 * @param {SanitizeOptions} [options]
 */
export async function setSanitizedHtml(el, html, options = {}) {
  el.replaceChildren(await sanitizeFragment(html, options));
}

/**
 * Wraps the output of {@link sanitizeHtml} in the Trusted Types policy `draqen-sanitize` (report-only
 * in the embed). Returns the plain string where Trusted Types is unavailable.
 * @param {string} sanitized output of sanitizeHtml, never raw input
 */
export function toTrustedHtml(sanitized) {
  try {
    policy ??= /** @type {any} */ (globalThis).trustedTypes?.createPolicy('draqen-sanitize', {
      createHTML: (/** @type {string} */ s) => s,
    });
    return policy ? policy.createHTML(sanitized) : sanitized;
  } catch {
    return sanitized;
  }
}
