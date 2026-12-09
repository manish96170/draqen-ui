// The supported locale set (F26-U33, docs i18n-keys.md 8.1 and 14, D-i18n-2 and D-i18n-7).
// One module declares it; everything else (negotiation, picker, check-i18n) reads it from here.
// Plural categories are the CLDR categories the catalogues must supply (verified against Intl in tests).

/**
 * @typedef {{ code: string, name: string, nativeName: string, dir: 'ltr'|'rtl', base: string | null,
 *   pluralCategories: readonly string[], enabled: boolean }} LocaleInfo
 * `base` is languages.fallback_code. `enabled: false` locales are known but hidden from the picker.
 */

const ONE_OTHER = Object.freeze(['one', 'other']);
const ONE_MANY_OTHER = Object.freeze(['one', 'many', 'other']);

/** @param {{ code: string, name: string, base: string | null, cats: readonly string[], native?: string }} o
 * @returns {LocaleInfo} */
const ltr = ({ code, name, base, cats, native = name }) =>
  Object.freeze({
    code,
    name,
    nativeName: native,
    dir: 'ltr',
    base,
    pluralCategories: cats,
    enabled: true,
  });

/** @type {readonly LocaleInfo[]} */
export const LOCALES = Object.freeze([
  ltr({ code: 'en', name: 'English', base: null, cats: ONE_OTHER }),
  ltr({ code: 'en-AU', name: 'English (Australia)', base: 'en', cats: ONE_OTHER }),
  ltr({ code: 'en-GB', name: 'English (United Kingdom)', base: 'en', cats: ONE_OTHER }),
  ltr({ code: 'en-US', name: 'English (United States)', base: 'en', cats: ONE_OTHER }),
  ltr({ code: 'es', name: 'Spanish', native: 'Español', base: null, cats: ONE_MANY_OTHER }),
  ltr({
    code: 'es-MX',
    name: 'Spanish (Mexico)',
    native: 'Español (México)',
    base: 'es',
    cats: ONE_MANY_OTHER,
  }),
  ltr({ code: 'fr', name: 'French', native: 'Français', base: null, cats: ONE_MANY_OTHER }),
  ltr({
    code: 'fr-CA',
    name: 'French (Canada)',
    native: 'Français (Canada)',
    base: 'fr',
    cats: ONE_MANY_OTHER,
  }),
  // First real RTL language (D-i18n-7): known, but hidden from the picker until reviewed and tested.
  Object.freeze({
    code: 'ar',
    name: 'Arabic',
    nativeName: 'العربية',
    dir: /** @type {'rtl'} */ ('rtl'),
    base: null,
    pluralCategories: Object.freeze(['zero', 'one', 'two', 'few', 'many', 'other']),
    enabled: false,
  }),
]);

export const SOURCE_LOCALE = 'en';

/** Generated test locales (never shipped): accented, long, pseudo-RTL. Only negotiated when asked for. */
export const PSEUDO_LOCALES = Object.freeze({
  'en-XA': Object.freeze({ base: 'en', dir: /** @type {'ltr'} */ ('ltr') }),
  'en-XL': Object.freeze({ base: 'en', dir: /** @type {'ltr'} */ ('ltr') }),
  'ar-XB': Object.freeze({ base: 'en', dir: /** @type {'rtl'} */ ('rtl') }),
});

const BY_CODE = new Map(LOCALES.map((l) => [l.code, l]));

/** @param {string} code @returns {LocaleInfo | undefined} */
export const getLocale = (code) => BY_CODE.get(code);

/** @returns {LocaleInfo[]} the locales a picker may list (enabled only) */
export const pickerLocales = () => LOCALES.filter((l) => l.enabled);

/** Primary language subtags written right to left (used for locales outside the set, e.g. pseudo). */
export const RTL_LANGUAGES = Object.freeze(
  new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb']),
);
