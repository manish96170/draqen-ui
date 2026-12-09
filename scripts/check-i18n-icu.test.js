import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { checkLocales } from './check-i18n.mjs';
import { generatePseudo } from './gen-pseudo.mjs';
import { scanSource } from './i18n-scan.mjs';

/** @type {string} */
let root;

/** @param {string} rel @param {unknown} content */
function write(rel, content) {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof content === 'string' ? content : JSON.stringify(content));
}
/** @param {Record<string, string>} en @param {Record<string, Record<string, string>>} [others] */
function catalogues(en, others = {}) {
  write('locales/en/list.json', en);
  for (const [lang, data] of Object.entries(others)) write(`locales/${lang}/list.json`, data);
}
const errorsOf = (/** @type {object} */ opts = {}) => checkLocales(root, new Map(), opts).errors;

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'i18n-icu-'));
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

describe('ICU syntax', () => {
  it.each([
    ['unterminated brace', 'Hello {name', /ICU syntax/],
    ['missing other', '{n, plural, one {x}}', /other/],
    ['raw html tag', '<script>x</script>', /ICU syntax.*bad_tag/],
    ['custom number pattern', '{n, number, 0.00}', /custom_style/],
    ['unbalanced apostrophe quote', "d'{count} fichiers", /unbalanced_quote/],
    [
      'too deep',
      '{a, select, x {{b, select, x {{c, select, x {{d, select, x {1} other {2}}} other {3}}} other {4}}} other {5}}',
      /nested deeper than 3/,
    ],
  ])('rejects %s', (_name, value, re) => {
    catalogues({ 'list.a.b.c': value });
    expect(errorsOf({ scan: false }).join('\n')).toMatch(re);
  });

  it('accepts apostrophes in French text and quoted braces', () => {
    catalogues({
      'list.a.b.c': "l'équipe n''a pas '{'x'}'",
      'list.a.b.d': '{n, number, ::percent} {d, date, ::yMMMd}',
    });
    expect(errorsOf({ scan: false })).toEqual([]);
  });
});

describe('parameter parity with en', () => {
  const en = {
    'list.a.b.c': '{count, plural, one {# <b>file</b> for {name}} other {# files for {name}}}',
  };

  it('passes when arguments, tags and plural type match', () => {
    catalogues(en, {
      fr: {
        'list.a.b.c':
          '{count, plural, one {# <b>fichier</b> pour {name}} many {# de fichiers pour {name}} other {# fichiers pour {name}}}',
      },
    });
    expect(errorsOf({ scan: false })).toEqual([]);
  });

  it('reports missing, extra and retyped arguments and tags', () => {
    catalogues(en, {
      fr: { 'list.a.b.c': '{count, select, other {# fichier pour {who}}}' },
      es: {
        'list.a.b.c':
          '{count, plural, one {# archivo} many {# de archivos} other {# archivos}} {name}',
      },
    });
    const out = errorsOf({ scan: false }).join('\n');
    expect(out).toMatch(/fr\/list.json.*argument \{count\} is "select", en has "plural"/);
    expect(out).toMatch(/fr\/list.json.*argument \{name\} is missing/);
    expect(out).toMatch(/fr\/list.json.*argument \{who\} is not in en/);
    expect(out).toMatch(/fr\/list.json.*tag <b> is missing/);
    expect(out).toMatch(/es\/list.json.*tag <b> is missing/);
  });

  it('checks term tokens too', () => {
    catalogues(
      { 'list.a.b.c': 'Create {term.issue.one|lower}' },
      { fr: { 'list.a.b.c': 'Créer {term.issue.one}' } },
    );
    expect(errorsOf({ scan: false }).join('\n')).toMatch(
      /term token \{term\.issue\.one\|lower\} is missing/,
    );
  });
});

describe('plural categories per language', () => {
  const en = { 'list.a.b.c': '{n, plural, one {# file} other {# files}}' };

  it('requires many for es and fr (CLDR), also in regional files', () => {
    catalogues(en, {
      es: { 'list.a.b.c': '{n, plural, one {# archivo} other {# archivos}}' },
      'fr-CA': { 'list.a.b.c': '{n, plural, one {# fichier} other {# fichiers}}' },
    });
    const out = errorsOf({ scan: false }).join('\n');
    expect(out).toMatch(/es\/list.json.*plural needs many for "es"/);
    expect(out).toMatch(/fr-CA\/list.json.*plural needs many for "fr-CA"/);
  });

  it('requires every category for a rich language and warns about unused ones', () => {
    catalogues(en, {
      ar: { 'list.a.b.c': '{n, plural, one {#} other {#}}' },
      ja: { 'list.a.b.c': '{n, plural, one {#} other {#}}' },
    });
    const r = checkLocales(root, new Map(), { scan: false });
    expect(r.errors.join('\n')).toMatch(/ar\/list.json.*needs zero, two, few, many/);
    expect(r.errors.join('\n')).not.toMatch(/ja\/list.json/);
    expect(r.warnings.join('\n')).toMatch(/ja\/list.json.*one, unused by "ja"/);
  });

  it('exact =n branches do not count as categories', () => {
    catalogues({ 'list.a.b.c': '{n, plural, =0 {none} one {# file} other {# files}}' });
    expect(errorsOf({ scan: false })).toEqual([]);
  });

  it('selectordinal needs the ordinal categories', () => {
    catalogues({ 'list.a.b.c': '{n, selectordinal, one {#st} other {#th}}' });
    expect(errorsOf({ scan: false }).join('\n')).toMatch(/needs two, few/);
  });
});

describe('key usage in src/', () => {
  it('reports missing keys from literal t() calls with file and line', () => {
    catalogues({ 'list.a.b.c': 'x' });
    write(
      'src/features/f/Page.jsx',
      "const a = t('list.a.b.c');\nconst b = i18n.t('list.nope.nope.x');\nconst c = t.rich('list.also.missing.x');\n",
    );
    const out = errorsOf();
    expect(out).toEqual([
      'src/features/f/Page.jsx:2: t("list.nope.nope.x") is not in locales/en',
      'src/features/f/Page.jsx:3: t("list.also.missing.x") is not in locales/en',
    ]);
  });

  it('dynamic keys need an annotation on the same or previous line, and the annotated keys must exist', () => {
    catalogues({ 'list.a.b.c': 'x', 'list.a.b.d': 'y' });
    write(
      'src/p.js',
      't(`list.${x}`);\nt(key); // i18n-key: list.a.b.c, list.a.b.d\n// i18n-key: list.a.b.nope\nt(other);\n',
    );
    const out = errorsOf();
    expect(out).toEqual([
      'src/p.js:4: t("list.a.b.nope") is not in locales/en',
      'src/p.js:1: dynamic i18n key: add a "// i18n-key: a.b.c" annotation',
    ]);
  });

  it('warns about unused keys, and strict mode turns them into errors', () => {
    catalogues({ 'list.a.b.c': 'x', 'list.a.b.d': 'y' });
    write('src/p.js', "export const k = 'list.a.b.c'; // labelKey in a manifest counts as a use\n");
    const r = checkLocales(root, new Map());
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual(['unused key "list.a.b.d" (no reference under src/)']);
    expect(errorsOf({ strictUnused: true })).toEqual([
      'unused key "list.a.b.d" (no reference under src/)',
    ]);
  });

  it('ignores comments, tests, the i18n runtime itself and words that merely end in t(', () => {
    catalogues({ 'list.a.b.c': 'x' });
    write(
      'src/ok.js',
      "// t('list.zzz.zzz.zzz') in a comment\n/** @param {string} key e.g. t('list.yyy.yyy.yyy') */\nconst r = split('x'); const s = cat(key); k = 'list.a.b.c';\n",
    );
    write('src/ok.test.js', "t('list.test.only.key')\n");
    write('src/platform/i18n/runtime.js', 'this.t(key, params)\n');
    expect(errorsOf()).toEqual([]);
  });

  it('scanSource exposes calls, dynamic sites and literal key strings', () => {
    write('src/a.js', "const x = t('a.b.c'); const y = 'list.q.r.s'; t(v);\n");
    const s = scanSource(root);
    expect(s.calls).toEqual([{ key: 'a.b.c', file: 'src/a.js', line: 1 }]);
    expect(s.dynamic).toHaveLength(1);
    expect([...s.literals].sort()).toEqual(['a.b.c', 'list.q.r.s']);
  });

  it('skips the scan without a src folder (older fixtures)', () => {
    catalogues({ 'list.a.b.c': 'x' });
    expect(checkLocales(root, new Map()).warnings).toEqual([]);
  });
});

describe('gen-pseudo', () => {
  it('writes the three pseudo-locales that parse and keep keys', () => {
    catalogues({ 'list.a.b.c': '{n, plural, one {# file} other {# files}}', 'list.a.b.d': 'Save' });
    const files = generatePseudo(root);
    expect(files).toHaveLength(3);
    const xa = JSON.parse(
      fs.readFileSync(path.join(root, 'locales/pseudo/en-XA/list.json'), 'utf8'),
    );
    expect(Object.keys(xa)).toEqual(['list.a.b.c', 'list.a.b.d']);
    expect(xa['list.a.b.d']).toMatch(/^\[Šáṽé~+\]$/);
    expect(errorsOf({ scan: false })).toEqual([]);
  });

  it('does nothing without locales/en', () => {
    expect(generatePseudo(root)).toEqual([]);
  });
});
