// Style injection for <draqen-app> (F26 9.2.5, ADR-016 mount modes). Nothing is added to
// document.head or document.adoptedStyleSheets: sheets live in the shadow root, or in a <style>
// inside the app's own root element in light mode, and go away with it.
// Variants come from the build-time `?dq` import (tools/dq-css.mjs): { shadow, layered, plain }.

/** @param {typeof globalThis} [g] */
export const supportsLayers = (g = globalThis) => typeof g.CSSLayerBlockRule !== 'undefined';

/** @param {object} root @param {typeof globalThis} [g] */
export const supportsAdopted = (root, g = globalThis) =>
  'adoptedStyleSheets' in root &&
  typeof g.CSSStyleSheet === 'function' &&
  typeof g.CSSStyleSheet.prototype?.replaceSync === 'function';

/**
 * @param {{ shadow: string, layered: string, plain: string }} variants
 * @param {'shadow' | 'light'} mount
 * @param {typeof globalThis} [g]
 */
export function pickVariant(variants, mount, g = globalThis) {
  if (mount === 'shadow') return variants.shadow;
  return supportsLayers(g) ? variants.layered : variants.plain;
}

/**
 * @param {object} o
 * @param {ShadowRoot | HTMLElement} o.target shadow root (shadow mount) or the app root element (light)
 * @param {string} o.id sheet id, used for the fallback <style data-dq-styles>
 * @param {{ shadow: string, layered: string, plain: string }} o.variants
 * @param {'shadow' | 'light'} o.mount
 * @param {string} [o.nonce] CSP nonce for the <style> element (light mode and the no-adoptedStyleSheets fallback)
 * @param {typeof globalThis} [o.env]
 * @returns {() => void} dispose
 */
export function installStyles({ target, id, variants, mount, nonce = '', env = globalThis }) {
  const css = pickVariant(variants, mount, env);
  if (mount === 'shadow' && supportsAdopted(target, env)) {
    const root = /** @type {ShadowRoot} */ (target);
    const sheet = new env.CSSStyleSheet();
    sheet.replaceSync(css);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    return () => {
      root.adoptedStyleSheets = root.adoptedStyleSheets.filter((s) => s !== sheet);
    };
  }
  const style = target.ownerDocument.createElement('style');
  style.setAttribute('data-dq-styles', id);
  if (nonce) style.setAttribute('nonce', nonce);
  style.textContent = css;
  target.prepend(style);
  return () => style.remove();
}
