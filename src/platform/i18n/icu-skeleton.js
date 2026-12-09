// ICU number and date skeletons -> Intl options. Skeletons only, never custom patterns (i18n-keys.md section 4).

const MAX_SKELETON = 40;
const DATE_RE = /^(?:y+|M+|d+|E+|j+|h+|H+|m+|s+|z+)+$/;
const DATE_TOKEN_RE = /y+|M+|d+|E+|j+|h+|H+|m+|s+|z+/g;
const WIDTH = /** @type {const} */ (['numeric', '2-digit', 'short', 'long', 'narrow']);

/** @param {number} n @returns {'numeric'|'2-digit'} */
const digits = (n) => (n === 2 ? '2-digit' : 'numeric');

/** @param {string} word @returns {Intl.NumberFormatOptions | null} */
function numberToken(word) {
  if (word === 'percent') return { style: 'percent' };
  if (word === 'integer') return { maximumFractionDigits: 0 };
  if (word === 'compact-short') return { notation: 'compact', compactDisplay: 'short' };
  if (word === 'compact-long') return { notation: 'compact', compactDisplay: 'long' };
  const cur = /^currency\/([A-Z]{3})$/.exec(word);
  if (cur) return { style: 'currency', currency: cur[1] };
  const unit = /^unit\/([a-z-]{3,30})$/.exec(word);
  if (!unit) return null;
  try {
    new Intl.NumberFormat('en', { style: 'unit', unit: unit[1] });
  } catch {
    return null;
  }
  return { style: 'unit', unit: unit[1] };
}

/** @param {string} skel @returns {Intl.NumberFormatOptions | null} */
function numberSkeleton(skel) {
  let out = {};
  for (const word of skel.split(' ').filter(Boolean)) {
    const part = numberToken(word);
    if (!part) return null;
    out = { ...out, ...part };
  }
  return out;
}

/** @param {string} tok @param {Intl.DateTimeFormatOptions} o @returns {boolean} false when unsupported or repeated */
function dateToken(tok, o) {
  const n = tok.length;
  const c = tok[0];
  /** @type {Record<string, () => Intl.DateTimeFormatOptions | null>} */
  const map = {
    y: () => (o.year || n > 2 ? null : { year: digits(n) }),
    M: () => (o.month || n > 5 ? null : { month: WIDTH[n - 1] }),
    d: () => (o.day || n > 2 ? null : { day: digits(n) }),
    E: () =>
      o.weekday || n > 5 ? null : { weekday: n <= 3 ? 'short' : n === 4 ? 'long' : 'narrow' },
    j: () => (o.hour || n > 2 ? null : { hour: digits(n) }),
    h: () => (o.hour || n > 2 ? null : { hour: digits(n), hour12: true }),
    H: () => (o.hour || n > 2 ? null : { hour: digits(n), hour12: false }),
    m: () => (o.minute || n > 2 ? null : { minute: '2-digit' }),
    s: () => (o.second || n > 2 ? null : { second: '2-digit' }),
    z: () => (o.timeZoneName ? null : { timeZoneName: 'short' }),
  };
  const part = map[c]();
  if (!part) return false;
  Object.assign(o, part);
  return true;
}

/** @param {string} skel @returns {Intl.DateTimeFormatOptions | null} */
function dateSkeleton(skel) {
  if (!DATE_RE.test(skel)) return null;
  /** @type {Intl.DateTimeFormatOptions} */
  const out = {};
  for (const tok of skel.match(DATE_TOKEN_RE) ?? []) if (!dateToken(tok, out)) return null;
  return out;
}

/**
 * @param {'number'|'date'|'time'} kind
 * @param {string | null} skel without the leading "::"; null = the default of the kind
 * @returns {Intl.NumberFormatOptions | Intl.DateTimeFormatOptions | null} null when unsupported
 */
export function parseSkeleton(kind, skel) {
  if (skel === null) {
    if (kind === 'date') return { dateStyle: 'medium' };
    return kind === 'time' ? { timeStyle: 'short' } : {};
  }
  if (skel.length > MAX_SKELETON) return null;
  return kind === 'number' ? numberSkeleton(skel) : dateSkeleton(skel);
}
