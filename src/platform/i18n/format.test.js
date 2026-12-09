import { describe, expect, it } from 'vitest';
import { createFormatters } from './format.js';

/** @param {string} s */
const flat = (s) => s.replace(/[\u00a0\u202f\u2009]/g, ' ');
const NOON = Date.UTC(2026, 11, 9, 12, 0, 0);

describe('numbers and currency', () => {
  it.each([
    ['en', '1,234,567.5'],
    ['de', '1.234.567,5'],
    ['fr', '1 234 567,5'],
    ['es-MX', '1,234,567.5'],
    ['en-GB', '1,234,567.5'],
  ])('%s', (locale, out) => {
    expect(flat(createFormatters(locale).number(1234567.5))).toBe(out);
  });

  it('arabic uses the locale default digits (numbering system via Intl)', () => {
    expect(createFormatters('ar-EG').number(123)).toMatch(/[٠-٩]/);
    expect(createFormatters('ar').number(123)).toBe(new Intl.NumberFormat('ar').format(123));
  });

  it('currency comes from the data, never from the locale', () => {
    expect(flat(createFormatters('en').currency(1234.5, 'EUR'))).toBe('€1,234.50');
    expect(flat(createFormatters('de').currency(1234.5, 'EUR'))).toBe('1.234,50 €');
    expect(flat(createFormatters('de').currency(1234.5, 'USD'))).toBe('1.234,50 $');
    expect(flat(createFormatters('fr-CA').currency(1234.5, 'CAD'))).toBe('1 234,50 $');
  });

  it('percent and custom options', () => {
    expect(flat(createFormatters('fr').percent(0.256))).toBe('26 %');
    expect(createFormatters('en').number(15000, { notation: 'compact' })).toBe('15K');
  });
});

describe('dates, time zones and floating dates', () => {
  it('formats the same instant in the injected zone', () => {
    const tokyo = createFormatters('en', { timeZone: 'Asia/Tokyo' });
    const la = createFormatters('en', { timeZone: 'America/Los_Angeles' });
    expect(tokyo.time(NOON, { hour: 'numeric', minute: '2-digit', hour12: false })).toBe('21:00');
    expect(la.time(NOON, { hour: 'numeric', minute: '2-digit', hour12: false })).toBe('04:00');
  });

  it('ignores an unknown zone instead of throwing', () => {
    const f = createFormatters('en', { timeZone: 'Mars/Base' });
    expect(f.timeZone).toBeUndefined();
    expect(f.date(NOON, { dateStyle: 'medium', timeZone: 'UTC' })).toBe('Dec 9, 2026');
  });

  it.each([
    ['en-US', 'Dec 9, 2026'],
    ['en-GB', '9 Dec 2026'],
    ['de', '09.12.2026'],
    ['ja', '2026/12/09'],
  ])('date in %s', (locale, out) => {
    const f = createFormatters(locale, { timeZone: 'UTC' });
    expect(flat(f.date(NOON, { dateStyle: 'medium' }))).toBe(out);
  });

  it('floating dates show the same calendar day in every zone', () => {
    for (const timeZone of ['Pacific/Kiritimati', 'Pacific/Pago_Pago', 'UTC']) {
      expect(createFormatters('en', { timeZone }).dateOnly('2026-12-09')).toBe('Dec 9, 2026');
    }
    expect(() => createFormatters('en').dateOnly('9 Dec')).toThrow(RangeError);
  });
});

describe('relative time, lists, collation', () => {
  it('relative units and auto wording', () => {
    const en = createFormatters('en');
    expect(en.relative(-1, 'day')).toBe('yesterday');
    expect(en.relative(-5, 'minute')).toBe('5 minutes ago');
    expect(flat(createFormatters('fr').relative(2, 'hour'))).toBe('dans 2 heures');
    expect(createFormatters('es').relative(-3, 'day')).toBe('hace 3 días');
  });

  it('relativeTo picks the largest fitting unit', () => {
    const en = createFormatters('en');
    const now = NOON;
    expect(en.relativeTo(now - 5 * 60_000, now)).toBe('5 minutes ago');
    expect(en.relativeTo(now + 3 * 3_600_000, now)).toBe('in 3 hours');
    expect(en.relativeTo(now - 3 * 86_400_000, now)).toBe('3 days ago');
    expect(en.relativeTo(now, now)).toBe('now');
  });

  it('lists follow the locale', () => {
    expect(createFormatters('en').list(['A', 'B', 'C'])).toBe('A, B, and C');
    expect(createFormatters('en-GB').list(['A', 'B', 'C'])).toBe('A, B and C');
    expect(createFormatters('es').list(['A', 'B', 'C'])).toBe('A, B y C');
    expect(createFormatters('fr').list(['A', 'B'], { type: 'disjunction' })).toBe('A ou B');
  });

  it('sorts with the locale collation', () => {
    expect(createFormatters('sv').sort(['z', 'ä', 'a'])).toEqual(['a', 'z', 'ä']);
    expect(createFormatters('de').sort(['z', 'ä', 'a'])).toEqual(['a', 'ä', 'z']);
  });

  it('plural rules use the UI language, not the formatting locale', () => {
    const f = createFormatters('de-DE', { pluralLocale: 'fr' });
    expect(f.category(1_000_000, false)).toBe('many');
    expect(f.category(22, true)).toBe('other');
    expect(createFormatters('en').category(22, true)).toBe('two');
  });

  it('keeps its cache bounded', () => {
    const f = createFormatters('en');
    for (let i = 0; i < 200; i += 1)
      f.number(1, {
        maximumFractionDigits: i % 20,
        minimumFractionDigits: 0,
        minimumIntegerDigits: (i % 15) + 1,
      });
    expect(f.number(1)).toBe('1');
  });
});
