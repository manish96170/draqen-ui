// Workspace branding hook (F26-U05, design-system 3.1/3.4). A deliberately small, validated setter:
// only the accent solid, its hover colour and the text on it can be replaced, only by plain hex
// colours, and only when the text-on-accent pair keeps WCAG AA. Everything else (focus ring, danger
// and success meaning, backgrounds, borders) is not brandable.
import { contrastRatio, MIN_TEXT, parseHex } from './color.js';

export const BRAND_TOKENS = Object.freeze(['accent-solid', 'accent-solid-hover', 'text-on-accent']);
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const LIGHT = '#ffffff';
const DARK = '#0f1011';

/** @param {string} hex @returns {string} #rrggbb lower case */
const full = (hex) =>
  '#' +
  (hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1)).toLowerCase();

/** @param {string} hex @param {number} amount 0..1 mixed towards black */
function darken(hex, amount) {
  const rgb = /** @type {number[]} */ (parseHex(hex)).map((v) => Math.round(v * (1 - amount)));
  return '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
}

/** @param {string} hex @param {number} amount 0..1 mixed towards white */
function lighten(hex, amount) {
  const rgb = /** @type {number[]} */ (parseHex(hex)).map((v) =>
    Math.round(v + (255 - v) * amount),
  );
  return '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
}

/** Hover goes darker; when that loses contrast with the text colour (dark text on a light accent) it goes lighter.
 * @param {string} accent @param {string} text @returns {string} */
function deriveHover(accent, text) {
  const ok = (/** @type {string} */ c) => !text || contrastRatio(text, c) >= MIN_TEXT;
  return [darken(accent, 0.12), lighten(accent, 0.12)].find(ok) ?? darken(accent, 0.12);
}

/** @param {string} bg @returns {string | null} white or near-black, whichever holds AA on bg */
const readableOn = (bg) => [LIGHT, DARK].find((c) => contrastRatio(c, bg) >= MIN_TEXT) ?? null;

/** @param {Record<string, unknown>} input @returns {{ values: Record<string, string>, errors: string[] }} */
function parseInput(input) {
  /** @type {string[]} */
  const errors = [];
  /** @type {Record<string, string>} */
  const values = {};
  for (const name of Object.keys(input)) {
    const value = input[name];
    if (!BRAND_TOKENS.includes(name))
      errors.push(`token "${name}" cannot be branded (allowed: ${BRAND_TOKENS.join(', ')})`);
    else if (typeof value !== 'string' || !HEX.test(value))
      errors.push(`${name}: only #rgb or #rrggbb colours are accepted`);
    else values[name] = full(value);
  }
  return { values, errors };
}

/** @param {Record<string, string>} v fills in text-on-accent and hover; returns contrast errors */
function completeAndCheck(v) {
  v['text-on-accent'] ??= readableOn(v['accent-solid']) ?? '';
  v['accent-solid-hover'] ??= deriveHover(v['accent-solid'], v['text-on-accent']);
  return ['accent-solid', 'accent-solid-hover']
    .filter((bg) => !v['text-on-accent'] || contrastRatio(v['text-on-accent'], v[bg]) < MIN_TEXT)
    .map((bg) => `text-on-accent on ${bg} is below ${MIN_TEXT}:1`);
}

/**
 * @param {Record<string, unknown>} input token name (without --dq-) -> #hex
 * @returns {{ ok: true, values: Record<string, string> } | { ok: false, errors: string[] }}
 */
export function validateBranding(input) {
  if (input === null || typeof input !== 'object')
    return { ok: false, errors: ['branding must be an object'] };
  const { values, errors } = parseInput(input);
  if (!errors.length && !values['accent-solid'] && Object.keys(values).length)
    errors.push(`${Object.keys(values)[0]} needs accent-solid`);
  if (!errors.length && values['accent-solid']) errors.push(...completeAndCheck(values));
  return errors.length ? { ok: false, errors } : { ok: true, values };
}

/**
 * Validate and apply. Nothing is applied when anything is invalid. Inline `!important` is needed
 * because light-mode token rules are `!important` too.
 * @param {HTMLElement} root the .dq-root element @param {Record<string, unknown>} input
 */
export function setBranding(root, input) {
  const result = validateBranding(input);
  if (!result.ok) return result;
  const state = stateOf(root);
  state.values = result.values;
  paint(root, state);
  return result;
}

/** @param {HTMLElement} root */
export function clearBranding(root) {
  const state = stateOf(root);
  state.values = null;
  paint(root, state);
}

/**
 * High contrast and forced colours must not be brand-tinted: while suppressed the brand is withheld,
 * and it comes back (when one is set) as soon as suppression ends.
 * @param {HTMLElement} root @param {boolean} suppressed
 */
export function suppressBranding(root, suppressed) {
  const state = stateOf(root);
  if (state.suppressed === suppressed) return;
  state.suppressed = suppressed;
  paint(root, state);
}

/** @typedef {{ values: Record<string, string> | null, suppressed: boolean }} BrandState */
const states = new WeakMap();
/** @param {HTMLElement} root @returns {BrandState} */
const stateOf = (root) => {
  if (!states.has(root)) states.set(root, { values: null, suppressed: false });
  return states.get(root);
};

/** @param {HTMLElement} root @param {BrandState} state */
function paint(root, state) {
  for (const name of BRAND_TOKENS) root.style.removeProperty(`--dq-${name}`);
  if (!state.values || state.suppressed) return;
  for (const [name, value] of Object.entries(state.values))
    root.style.setProperty(`--dq-${name}`, value, 'important');
}
