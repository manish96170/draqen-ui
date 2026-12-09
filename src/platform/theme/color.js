// WCAG 2.x colour maths shared by the contrast script and the branding validator. No dependencies.

/** @param {string} hex #rgb or #rrggbb @returns {[number, number, number] | null} */
export function parseHex(hex) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex);
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return /** @type {[number, number, number]} */ (
    [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
  );
}

/** @param {string} hex @returns {number} relative luminance, 0..1 */
export function luminance(hex) {
  const rgb = parseHex(hex);
  if (!rgb) throw new Error(`not a hex colour: ${hex}`);
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** @param {string} a @param {string} b @returns {number} contrast ratio, 1..21 */
export function contrastRatio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export const MIN_TEXT = 4.5;
export const MIN_UI = 3;
