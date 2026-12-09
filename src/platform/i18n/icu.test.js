import { describe, expect, it } from 'vitest';
import { IcuError, parse } from './icu-parse.js';
import { evaluate, toText } from './icu-format.js';
import { createFormatters } from './format.js';
import { inspect } from './icu-inspect.js';

/** @param {string} msg @param {Record<string, unknown>} [params] @param {string} [locale] */
const fmt = (msg, params = {}, locale = 'en') =>
  toText(evaluate(parse(msg), params, { formats: createFormatters(locale), locale }));
/** @param {string} msg @param {object} [lim] @returns {string} the IcuError code, or 'ok' */
const codeOf = (msg, lim) => {
  try {
    parse(msg, lim);
    return 'ok';
  } catch (e) {
    expect(e).toBeInstanceOf(IcuError);
    return /** @type {IcuError} */ (e).code;
  }
};

describe('formatting table', () => {
  it.each([
    ['Hello', {}, 'Hello'],
    ['Hello {name}', { name: 'Ada' }, 'Hello Ada'],
    ["It''s {name}'s", { name: 'X' }, "It's X's"],
    ["'{'literal'}'", {}, '{literal}'],
    ["l'équipe", {}, "l'équipe"],
    ['a < b and c > d', {}, 'a < b and c > d'],
    ['{n, number}', { n: 1234.5 }, '1,234.5'],
    ['{n, number, ::percent}', { n: 0.256 }, '26%'],
    ['{n, number, ::currency/EUR}', { n: 9.5 }, '€9.50'],
    ['{n, number, ::compact-short}', { n: 15000 }, '15K'],
    ['{d, date, ::yMMMd}', { d: Date.UTC(2026, 11, 9, 12) }, 'Dec 9, 2026'],
    ['{count, plural, =0 {No files} one {# file} other {# files}}', { count: 0 }, 'No files'],
    ['{count, plural, one {# file} other {# files}}', { count: 1 }, '1 file'],
    ['{count, plural, one {# file} other {# files}}', { count: 1234 }, '1,234 files'],
    [
      '{count, plural, offset:1 =0 {nobody} =1 {you} one {you and # other} other {you and # others}}',
      { count: 3 },
      'you and 2 others',
    ],
    ['{k, select, a {A} b {B} other {?}}', { k: 'b' }, 'B'],
    ['{k, select, a {A} other {?}}', { k: 'zzz' }, '?'],
    ['{n, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}', { n: 22 }, '22nd'],
    ['{n, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}', { n: 11 }, '11th'],
    [
      '{g, select, f {{n, plural, one {# her file} other {# her files}}} other {{n, plural, one {# file} other {# files}}}}',
      { g: 'f', n: 2 },
      '2 her files',
    ],
    ['<b>bold</b> and <i><code>x</code></i> <kbd>k</kbd> <link>l</link>', {}, 'bold and x k l'],
    ['{count, plural, one {<b>#</b> item} other {<b>#</b> items}}', { count: 5 }, '5 items'],
    ['Create {term.issue.one|lower}', {}, 'Create issue'],
  ])('%s', (msg, params, out) => {
    expect(fmt(msg, params)).toBe(out);
  });

  it('formats # and plural categories with the language rules (es many, fr zero)', () => {
    const m = '{n, plural, one {# archivo} many {# de archivos} other {# archivos}}';
    expect(fmt(m, { n: 1_000_000 }, 'es')).toBe(
      `${new Intl.NumberFormat('es').format(1e6)} de archivos`,
    );
    expect(fmt(m, { n: 2 }, 'es')).toBe('2 archivos');
    const f = '{n, plural, one {# fichier} many {# de fichiers} other {# fichiers}}';
    expect(fmt(f, { n: 0 }, 'fr')).toBe('0 fichier');
    expect(fmt(f, { n: 1_000_000 }, 'fr')).toBe(
      `${new Intl.NumberFormat('fr').format(1e6)} de fichiers`,
    );
    expect(fmt(f, { n: 2 }, 'fr')).toBe('2 fichiers');
  });

  it('keeps arguments out of markup: values are plain text', () => {
    const evil = '<img src=x onerror=alert(1)>{name}';
    expect(fmt('Hi {name}', { name: evil })).toBe(`Hi ${evil}`);
    const parts = evaluate(
      parse('<b>{name}</b>'),
      { name: evil },
      { formats: createFormatters('en'), locale: 'en' },
    );
    expect(parts).toEqual([{ tag: 'b', children: [evil] }]);
  });

  it('reads own params only (no prototype lookups)', () => {
    expect(() => fmt('{toString}', {})).toThrow(/missing argument/);
    expect(fmt('{k, select, __proto__ {P} other {O}}', { k: '__proto__' })).toBe('P');
    expect(fmt('{k, select, constructor {C} other {O}}', { k: 'toString' })).toBe('O');
  });

  it('throws FormatError for missing or mistyped arguments', () => {
    expect(() => fmt('{a}', {})).toThrow(/missing argument "a"/);
    expect(() => fmt('{n, number}', { n: 'abc' })).toThrow(/must be a number/);
    expect(() => fmt('{d, date, ::yMd}', { d: 'not a date' })).toThrow(/must be a date/);
    expect(() => fmt('{n, plural, other {#}}', { n: {} })).toThrow(/must be a number/);
  });
});

describe('rejected syntax', () => {
  it.each([
    ['{', 'unterminated'],
    ['Hello {name', 'unterminated'],
    ['Hello {name, plural, one {# a} other {# b}', 'unterminated'],
    ['{n, plural, one {x}}', 'missing_other'],
    ['{k, select, a {x}}', 'missing_other'],
    ['oops }', 'unmatched_brace'],
    ['{ a b }', 'bad_name'],
    ['{n, plural one {x} other {y}}', 'expected'],
    ['{n, custom, other {x}}', 'bad_type'],
    ['{n, number, 0.00}', 'custom_style'],
    ['{n, number, ::nonsense}', 'bad_skeleton'],
    ['{d, date, short}', 'custom_style'],
    ['{n, plural, one {a} one {b} other {c}}', 'duplicate_selector'],
    ['{n, plural, few2 {a} other {c}}', 'bad_selector'],
    ['{n, plural, offset:x other {c}}', 'bad_offset'],
    ['<script>alert(1)</script>', 'bad_tag'],
    ['<link href="https://x">y</link>', 'tag_attributes'],
    ['<b>open', 'unterminated_tag'],
    ['<b>x</i>', 'mismatched_tag'],
    ['x</b>', 'mismatched_tag'],
    ['<b/>', 'bad_tag'],
    ['<img src=x>', 'bad_tag'],
    ['<em>x</em>', 'bad_tag'],
    ['<strong>x</strong>', 'bad_tag'],
    ['a<br/>b', 'bad_tag'],
    ['<a>x</a>', 'bad_tag'],
  ])('%s -> %s', (msg, code) => {
    expect(codeOf(msg)).toBe(code);
  });

  it('strict quotes flag an unterminated apostrophe quote', () => {
    expect(codeOf("d'{count}", { strictQuotes: true })).toBe('unbalanced_quote');
    expect(codeOf("d'{count}")).toBe('ok');
  });

  it('rejects non-strings', () => {
    // @ts-expect-error
    expect(codeOf(null)).toBe('not_string');
  });
});

describe('bounded work on hostile input', () => {
  /** @param {() => void} fn */
  const quick = (fn) => {
    const t0 = performance.now();
    fn();
    expect(performance.now() - t0).toBeLessThan(500);
  };

  it('deep nesting hits the depth limit, not the stack', () => {
    const depth = 50_000;
    const msg = '{a, select, x {'.repeat(depth);
    quick(() => expect(codeOf(msg, { maxLength: 1e7 })).toBe('too_deep'));
    quick(() => expect(codeOf('<b>'.repeat(depth), { maxLength: 1e7 })).toBe('too_deep'));
    /** @type {(n: number) => string} */
    const nested = (n) => (n === 0 ? 'x' : `{a, plural, other {${nested(n - 1)}}}`);
    expect(codeOf(nested(8))).toBe('ok');
    expect(codeOf(nested(9))).toBe('too_deep');
  });

  it('huge plural hits the branch limit', () => {
    const branches = Array.from({ length: 5000 }, (_, i) => `=${i} {x}`).join(' ');
    quick(() =>
      expect(codeOf(`{n, plural, ${branches} other {y}}`, { maxLength: 1e7 })).toBe(
        'too_many_branches',
      ),
    );
  });

  it('overlong and node-heavy messages are refused up front or early', () => {
    quick(() => expect(codeOf('a'.repeat(1_000_000))).toBe('too_long'));
    quick(() => expect(codeOf('{a}'.repeat(10_000), { maxLength: 1e7 })).toBe('too_big'));
  });

  it('unterminated braces and quotes fail fast', () => {
    quick(() => expect(codeOf('{'.repeat(4000))).not.toBe('ok'));
    quick(() => expect(typeof codeOf("'{".repeat(2000))).toBe('string'));
    quick(() => expect(codeOf('{a, plural, one {'.repeat(100))).not.toBe('ok'));
  });

  it('a long run of plain text and quotes is linear', () => {
    quick(() => parse("''".repeat(2400) + 'x'.repeat(100)));
  });
});

describe('inspect', () => {
  it('collects arguments, tags, terms, plurals and nesting', () => {
    const f = inspect(
      parse(
        '{c, plural, one {<b>{n, number}</b> {term.issue.one|lower}} other {{k, select, a {x} other {y}}}}',
      ),
    );
    expect([...f.args]).toEqual([
      ['c', 'plural'],
      ['n', 'number'],
      ['k', 'select'],
    ]);
    expect([...f.tags]).toEqual(['b']);
    expect([...f.terms]).toEqual(['issue.one|lower']);
    expect(f.plurals[0].selectors).toEqual(['one', 'other']);
    expect(f.nesting).toBe(2);
  });
});

describe('rich text tags', () => {
  it('match the allowlist of i18n-keys.md section 4', async () => {
    const { ALLOWED_TAGS } = await import('./index.js');
    expect([...ALLOWED_TAGS].sort()).toEqual(['b', 'code', 'i', 'kbd', 'link']);
  });
});
