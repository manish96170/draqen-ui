import { describe, expect, it } from 'vitest';
import {
  cellKind,
  errorText,
  filterFields,
  isFiltered,
  NO_FILTERS,
  nameOf,
  optionsOf,
  slugOf,
  textOf,
} from './fields-model.js';

const F = [
  { key: 'title', kind: 'builtin', type: 'text', archived: false, name_i18n: { en: 'Title' } },
  {
    key: 'tier',
    kind: 'custom',
    type: 'select',
    archived: false,
    name_i18n: { en: 'Customer tier' },
  },
  { key: 'old', kind: 'custom', type: 'text', archived: true, name_i18n: { en: 'Old one' } },
];

describe('fields model', () => {
  it('shows active fields by default and filters by search, kind, type and status', () => {
    const run = (/** @type {object} */ p) =>
      filterFields(/** @type {any} */ (F), { ...NO_FILTERS, ...p }, 'en').map((f) => f.key);
    expect(run({})).toEqual(['title', 'tier']);
    expect(run({ status: 'archived' })).toEqual(['old']);
    expect(run({ status: 'all' })).toEqual(['title', 'tier', 'old']);
    expect(run({ kind: 'custom' })).toEqual(['tier']);
    expect(run({ type: 'select' })).toEqual(['tier']);
    expect(run({ q: 'TIER' })).toEqual(['tier']);
    expect(run({ q: 'tit' })).toEqual(['title']);
    expect(isFiltered(NO_FILTERS)).toBe(false);
    expect(isFiltered({ ...NO_FILTERS, q: 'x' })).toBe(true);
  });

  it('picks the name in the locale, then its base language, then English, then the key', () => {
    expect(textOf({ en: 'A', 'fr-CA': 'B' }, 'fr-CA')).toBe('B');
    expect(textOf({ en: 'A', fr: 'C' }, 'fr-CA')).toBe('C');
    expect(textOf({ en: 'A' }, 'de')).toBe('A');
    expect(nameOf(/** @type {any} */ ({ key: 'k', name_i18n: {} }), 'en')).toBe('k');
  });

  it('turns a label into a key slug and a text area into unique options', () => {
    expect(slugOf('Story Points!')).toBe('story_points');
    expect(slugOf('9 lives')).toBe('_9_lives');
    expect(optionsOf('Gold\n\n Silver \nGold', 'en')).toEqual([
      { key: 'gold', label_i18n: { en: 'Gold' } },
      { key: 'silver', label_i18n: { en: 'Silver' } },
    ]);
  });

  it('words matrix cells and maps errors to catalogue keys', () => {
    expect([true, false, null, 'on_create'].map(cellKind)).toEqual(['yes', 'no', 'none', 'mode']);
    const t = (/** @type {string} */ k) => k;
    expect(errorText(t, { code: 'version_conflict' })).toBe('admin_fields.error.conflict.body');
    expect(errorText(t, { code: 'duplicate' })).toBe('admin_fields.error.duplicate.body');
    expect(errorText(t, { status: 403 })).toBe('admin_fields.error.forbidden.body');
    expect(errorText(t, {})).toBe('admin_fields.error.generic.body');
  });
});
