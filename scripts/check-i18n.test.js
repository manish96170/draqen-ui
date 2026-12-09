import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { checkLocales } from './check-i18n.mjs';

/** @type {string} */
let root;

/** @param {string} rel @param {unknown} content */
function write(rel, content) {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof content === 'string' ? content : JSON.stringify(content));
}

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'i18n-'));
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

const en = {
  $meta: { ns: 'list', lang: 'en' },
  'list.bulk.bar.selected': 'x',
  'list.tab.a.label': 'A',
};

describe('checkLocales', () => {
  it('passes and says so when there are no locale files', () => {
    const r = checkLocales(root);
    expect(r.errors).toEqual([]);
    expect(r.summary[0]).toMatch(/no locale files/);
  });

  it('accepts a valid en catalogue and a subset translation', () => {
    write('locales/en/list.json', en);
    write('locales/es/list.json', { 'list.tab.a.label': 'A' });
    const r = checkLocales(root);
    expect(r.errors).toEqual([]);
    expect(r.summary).toContain('en: 1 namespace(s), 2 key(s)');
  });

  it('ignores _meta, _context and pseudo folders', () => {
    write('locales/en/list.json', en);
    write('locales/en/_context/list.json', { anything: 1 });
    write('locales/pseudo/list.json', 'not json');
    expect(checkLocales(root).errors).toEqual([]);
  });

  it('reports invalid JSON and non-object files', () => {
    write('locales/en/list.json', '{ nope');
    write('locales/en/shell.json', '[]');
    expect(checkLocales(root).errors).toHaveLength(2);
  });

  it.each([
    ['too few segments', 'list.title'],
    ['too many segments', 'list.a.b.c.d.e'],
    ['uppercase', 'list.Bulk.bar.selected'],
    ['dash', 'list.bulk-bar.x.y'],
  ])('rejects bad key shape: %s', (_name, key) => {
    write('locales/en/list.json', { [key]: 'x' });
    expect(checkLocales(root).errors.join()).toMatch(/bad key shape/);
  });

  it('rejects keys outside the file namespace', () => {
    write('locales/en/list.json', { 'detail.a.b.c': 'x' });
    expect(checkLocales(root).errors.join()).toMatch(/outside the "list" namespace/);
  });

  it('rejects unsorted keys, non-string values and $meta mismatch', () => {
    write('locales/en/list.json', {
      $meta: { ns: 'other', lang: 'en' },
      'list.b.c.d': 'x',
      'list.a.c.d': 1,
    });
    const text = checkLocales(root).errors.join('\n');
    expect(text).toMatch(/not sorted/);
    expect(text).toMatch(/must be a string/);
    expect(text).toMatch(/\$meta/);
  });

  it('rejects keys that en does not have, and namespaces en does not have', () => {
    write('locales/en/list.json', en);
    write('locales/fr/list.json', { 'list.extra.a.b': 'x' });
    write('locales/fr/detail.json', { 'detail.a.b.c': 'x' });
    const text = checkLocales(root).errors.join('\n');
    expect(text).toMatch(/"list.extra.a.b" is not in en/);
    expect(text).toMatch(/no en\/detail.json/);
  });

  it('requires en when another language exists', () => {
    write('locales/fr/list.json', { 'list.a.b.c': 'x' });
    expect(checkLocales(root).errors.join()).toMatch(/locales\/en is missing/);
  });

  it('derives ownership: a feature-declared namespace needs its en file, others are platform', () => {
    write('locales/en/list.json', en);
    write('locales/en/kb.json', { 'kb.a.b.c': 'x' });
    const owners = new Map([
      ['kb', 'kb'],
      ['inbox', 'inbox'],
    ]);
    const text = checkLocales(root, owners).errors.join('\n');
    expect(text).toMatch(
      /namespace "inbox" declared by feature "inbox" has no locales\/en\/inbox.json/,
    );
    expect(text).not.toMatch(/"kb" declared/);
    expect(text).not.toMatch(/"list"/);
  });
});

describe('the CLI on the real repo', () => {
  it('exits 0 and derives owners from the feature manifests', () => {
    const cwd = process.cwd();
    const r = spawnSync(process.execPath, ['scripts/check-i18n.mjs'], { cwd, encoding: 'utf8' });
    expect(r.stdout).toContain('check-i18n: ok');
    expect(r.status).toBe(0);
  });
});
