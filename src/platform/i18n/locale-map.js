// BCP 47 normalisation, regional fallback table (i18n-keys.md 8.1) and negotiation (F26-U33).
import { LOCALES, PSEUDO_LOCALES, RTL_LANGUAGES, SOURCE_LOCALE, getLocale } from './locale-set.js';

const MAX_TAG = 35;

/** Unsupported regions mapped before the generic rules (i18n-keys.md 8.1 rule 3). */
const REGION_TABLE = new Map([
  ['en-IE', 'en-GB'],
  ['en-ZA', 'en-GB'],
  ['en-IN', 'en-GB'],
  ['en-CA', 'en-GB'],
  ['en-NZ', 'en-AU'],
  ['es-419', 'es-MX'],
  ['es-US', 'es-MX'],
]);

/**
 * @param {unknown} tag "en_AU", "EN-au", "es-419", ...
 * @returns {string | null} canonical language[-Script][-REGION] or null when not a valid tag
 */
export function normalizeLocale(tag) {
  if (typeof tag !== 'string' || tag.length === 0 || tag.length > MAX_TAG) return null;
  try {
    const l = new Intl.Locale(tag.replace(/_/g, '-'));
    return [l.language, l.script, l.region].filter(Boolean).join('-');
  } catch {
    return null;
  }
}

/** @param {string} tag normalised @returns {boolean} */
export const isPseudo = (tag) => Object.hasOwn(PSEUDO_LOCALES, tag);

/** @param {string} code normalised locale @returns {'ltr'|'rtl'} */
export function directionOf(code) {
  const known = getLocale(code);
  if (known) return known.dir;
  if (isPseudo(code)) return PSEUDO_LOCALES[/** @type {keyof typeof PSEUDO_LOCALES} */ (code)].dir;
  return RTL_LANGUAGES.has(code.split('-')[0]) ? 'rtl' : 'ltr';
}

/**
 * Maps one requested tag to a supported locale: exact, regional table, then the same language.
 * @param {unknown} tag
 * @param {{ pseudo?: boolean, supported?: ReadonlySet<string> }} [opts]
 * @returns {string | null}
 */
export function resolveLocale(tag, opts = {}) {
  const code = normalizeLocale(tag);
  if (!code) return null;
  const ok = opts.supported ?? new Set(LOCALES.filter((l) => l.enabled).map((l) => l.code));
  if (opts.pseudo && isPseudo(code)) return code;
  if (ok.has(code)) return code;
  const mapped = REGION_TABLE.get(code);
  if (mapped && ok.has(mapped)) return mapped;
  const lang = code.split('-')[0];
  return ok.has(lang) ? lang : null;
}

/**
 * First requested language (navigator.languages order) that maps to a supported locale.
 * @param {unknown} requested a tag or a list of tags
 * @param {{ pseudo?: boolean, supported?: ReadonlySet<string>, fallback?: string }} [opts]
 * @returns {string}
 */
export function negotiateLocale(requested, opts = {}) {
  const list = Array.isArray(requested) ? requested : [requested];
  for (const tag of list.slice(0, 20)) {
    const hit = resolveLocale(tag, opts);
    if (hit) return hit;
  }
  return opts.fallback ?? SOURCE_LOCALE;
}

/**
 * Catalogue lookup order for a locale, most specific first, always ending in en.
 * `fr-CA` -> [fr-CA, fr, en]; `es-AR` -> [es, en]; `en-NZ` -> [en-AU, en]; `ar-XB` -> [ar-XB, en].
 * @param {string} locale
 * @param {string[]} [extra] workspace default language chain, tried before en
 * @returns {string[]}
 */
export function fallbackChainFor(locale, extra = []) {
  const chain = /** @type {string[]} */ ([]);
  /** @param {string | null | undefined} code */
  const add = (code) => {
    if (code && !chain.includes(code)) chain.push(code);
  };
  const code = resolveLocale(locale, { pseudo: true }) ?? normalizeLocale(locale);
  add(code);
  if (code && isPseudo(code))
    add(PSEUDO_LOCALES[/** @type {keyof typeof PSEUDO_LOCALES} */ (code)].base);
  else add(code && getLocale(code)?.base);
  for (const e of extra) {
    const r = resolveLocale(e);
    add(r);
    add(r && getLocale(r)?.base);
  }
  add(SOURCE_LOCALE);
  return chain;
}
