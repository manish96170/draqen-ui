// Direction and language on the app root (i18n-keys.md section 12). The host page's dir is never trusted
// or touched: only our own root element is set, in both mount modes (shadow tree or light DOM).
import { directionOf } from './locale-map.js';

/**
 * Sets lang and dir on `el`. An inline `direction` with !important is added as well, because a careless
 * host stylesheet (light mount) can otherwise override the dir attribute with its own !important rule.
 * @param {HTMLElement} el @param {string} locale
 */
export function applyDirection(el, locale) {
  const dir = directionOf(locale);
  el.setAttribute('lang', locale);
  el.setAttribute('dir', dir);
  el.style.setProperty('direction', dir, 'important');
}

/**
 * Keeps `el` in sync with the runtime locale. Call the returned function on unmount.
 * @param {{ locale: string, subscribe(fn: () => void): () => void }} i18n @param {HTMLElement} el
 * @returns {() => void}
 */
export function bindRoot(i18n, el) {
  applyDirection(el, i18n.locale);
  return i18n.subscribe(() => applyDirection(el, i18n.locale));
}
