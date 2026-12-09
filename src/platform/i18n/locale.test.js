import { describe, expect, it } from 'vitest';
import { LOCALES, PSEUDO_LOCALES, getLocale, pickerLocales } from './locale-set.js';
import {
  directionOf,
  fallbackChainFor,
  negotiateLocale,
  normalizeLocale,
  resolveLocale,
} from './locale-map.js';

describe('locale set (D-i18n-2, D-i18n-7)', () => {
  it('lists the eight launch languages in the picker; ar is known but hidden', () => {
    expect(pickerLocales().map((l) => l.code)).toEqual([
      'en',
      'en-AU',
      'en-GB',
      'en-US',
      'es',
      'es-MX',
      'fr',
      'fr-CA',
    ]);
    expect(getLocale('ar')).toMatchObject({ dir: 'rtl', enabled: false });
    expect(LOCALES.filter((l) => l.dir === 'rtl').map((l) => l.code)).toEqual(['ar']);
  });

  it('regional locales point at their base (languages.fallback_code)', () => {
    const bases = Object.fromEntries(LOCALES.map((l) => [l.code, l.base]));
    expect(bases).toMatchObject({
      en: null,
      'en-AU': 'en',
      'en-GB': 'en',
      'en-US': 'en',
      es: null,
      'es-MX': 'es',
      fr: null,
      'fr-CA': 'fr',
    });
  });

  it.each(LOCALES)(
    'plural categories of $code match CLDR through Intl',
    ({ code, pluralCategories }) => {
      const need = new Intl.PluralRules(code).resolvedOptions().pluralCategories;
      expect([...pluralCategories].sort()).toEqual([...need].sort());
    },
  );

  it('es and fr have the many category (1000000)', () => {
    for (const l of ['es', 'es-MX', 'fr', 'fr-CA']) {
      expect(new Intl.PluralRules(l).select(1_000_000)).toBe('many');
    }
    expect(new Intl.PluralRules('fr').select(0)).toBe('one');
    expect(new Intl.PluralRules('fr').select(1)).toBe('one');
    expect(new Intl.PluralRules('fr').select(2)).toBe('other');
  });
});

describe('normalizeLocale', () => {
  it.each([
    ['en_AU', 'en-AU'],
    ['es_MX', 'es-MX'],
    ['fr_CA', 'fr-CA'],
    ['EN-us', 'en-US'],
    ['es-419', 'es-419'],
    ['zh-hans-cn', 'zh-Hans-CN'],
    ['en-US-u-ca-buddhist', 'en-US'],
  ])('%s -> %s', (input, out) => expect(normalizeLocale(input)).toBe(out));

  it.each([
    ['', null],
    ['not a tag', null],
    ['x'.repeat(100), null],
    [42, null],
    [null, null],
    ['en-', null],
  ])('rejects %j', (input, out) => expect(normalizeLocale(input)).toBe(out));
});

describe('resolveLocale (fallback table)', () => {
  it.each([
    ['es-AR', 'es'],
    ['es-ES', 'es'],
    ['es-CO', 'es'],
    ['en-NZ', 'en-AU'],
    ['es-419', 'es-MX'],
    ['es-US', 'es-MX'],
    ['en-CA', 'en-GB'],
    ['en-IE', 'en-GB'],
    ['en-ZA', 'en-GB'],
    ['en-IN', 'en-GB'],
    ['fr-BE', 'fr'],
    ['fr-CH', 'fr'],
    ['fr-FR', 'fr'],
    ['fr-CA', 'fr-CA'],
    ['en_AU', 'en-AU'],
    ['pt-BR', null],
    ['ar', null],
    ['de', null],
  ])('%s -> %s', (tag, out) => expect(resolveLocale(tag)).toBe(out));

  it('pseudo locales resolve only when asked', () => {
    expect(resolveLocale('en-XA')).toBe('en');
    expect(resolveLocale('en-XA', { pseudo: true })).toBe('en-XA');
    expect(Object.keys(PSEUDO_LOCALES)).toEqual(['en-XA', 'en-XL', 'ar-XB']);
  });
});

describe('negotiateLocale (navigator.languages)', () => {
  it('takes the first language that maps to a supported one', () => {
    expect(negotiateLocale(['de-DE', 'es-AR', 'en'])).toBe('es');
    expect(negotiateLocale(['pt-BR', 'fr-CA', 'fr'])).toBe('fr-CA');
    expect(negotiateLocale('en_GB')).toBe('en-GB');
  });
  it('falls back to en for nothing, garbage and hidden languages', () => {
    expect(negotiateLocale([])).toBe('en');
    expect(negotiateLocale(['', 'zz-ZZ', 'ar'])).toBe('en');
    expect(negotiateLocale(undefined)).toBe('en');
    expect(negotiateLocale(['ja'], { fallback: 'fr' })).toBe('fr');
  });
  it('looks at no more than 20 entries', () => {
    expect(negotiateLocale([...Array(25).fill('ja'), 'fr'])).toBe('en');
  });
});

describe('fallbackChainFor', () => {
  it.each([
    ['fr-CA', ['fr-CA', 'fr', 'en']],
    ['es-MX', ['es-MX', 'es', 'en']],
    ['es-AR', ['es', 'en']],
    ['en-NZ', ['en-AU', 'en']],
    ['en', ['en']],
    ['ar-XB', ['ar-XB', 'en']],
    ['ar', ['ar', 'en']],
    ['junk!!', ['en']],
  ])('%s', (tag, chain) => expect(fallbackChainFor(tag)).toEqual(chain));

  it('puts the workspace default chain before en without duplicates', () => {
    expect(fallbackChainFor('fr', ['es-MX', 'fr'])).toEqual(['fr', 'es-MX', 'es', 'en']);
  });
});

describe('directionOf', () => {
  it.each([
    ['en', 'ltr'],
    ['fr-CA', 'ltr'],
    ['ar', 'rtl'],
    ['ar-XB', 'rtl'],
    ['he', 'rtl'],
    ['fa-IR', 'rtl'],
    ['ja', 'ltr'],
  ])('%s is %s', (tag, dir) => expect(directionOf(tag)).toBe(dir));
});
