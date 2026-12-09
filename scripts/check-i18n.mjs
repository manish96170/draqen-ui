// i18n catalogue checker (ci-cd.md stage 1). Rules come from docs/i18n-keys.md in the docs repo:
//  - locales/<lang>/<ns>.json is a flat { "<key>": "<string>" } object, UTF-8, keys sorted;
//  - key shape <ns>.<feature>.<element>.<state>: 3 to 5 lowercase snake_case segments, max 80 chars,
//    and the first segment equals the file name (a file only holds keys of its own namespace);
//  - `en` is the source: other languages may not define keys that `en` lacks (no orphans);
//  - namespace ownership is derived: a feature owns the namespaces in its feature.js `i18n` field and
//    each needs locales/en/<ns>.json; other namespaces are platform-owned (no shared list to edit).
//  - every message is valid ICU (apostrophes balanced, nesting <= 3, plural/select have `other`), arguments,
//    tags and term tokens match en, and plural branches cover the CLDR categories of the language;
//  - t('literal.key') call sites in src/ must exist in en; dynamic keys need `// i18n-key: a.b.c`;
//    en keys no code refers to are reported as warnings (--strict-unused makes them errors).
// Not checked yet: term word denylist, translation length ratio, missing translations (warnings later).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkOwnership } from './i18n-ownership.mjs';
import { lintMessages } from './i18n-icu-lint.mjs';
import { scanSource } from './i18n-scan.mjs';

export { checkOwnership };

const RESERVED = new Set(['$meta', '$deprecated']);
const KEY_RE = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,4}$/;
const NS_RE = /^[a-z][a-z0-9_]*$/;
const LANG_RE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const MAX_KEY = 80;
const MAX_EN_VALUE = 500;

/** @param {string} dir */
const subdirs = (dir) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort()
    : [];

/**
 * @param {string} file
 * @param {string[]} errors
 * @returns {Record<string, unknown> | null}
 */
function readCatalogue(file, errors) {
  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    errors.push(`${file}: invalid JSON (${/** @type {Error} */ (e).message})`);
    return null;
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    errors.push(`${file}: top level must be a flat object`);
    return null;
  }
  return data;
}

/**
 * @typedef {{ where: string, lang: string, ns: string }} FileCtx
 */

/**
 * @param {FileCtx} ctx
 * @param {Record<string, unknown>} data
 * @param {string[]} errors
 * @returns {string[]} message keys of the file
 */
function checkFile(ctx, data, errors) {
  const { where, lang, ns } = ctx;
  const meta = /** @type {Record<string, unknown> | undefined} */ (data.$meta);
  if (meta !== undefined && (meta.ns !== ns || meta.lang !== lang)) {
    errors.push(`${where}: $meta.ns/$meta.lang must be "${ns}"/"${lang}"`);
  }
  const keys = Object.keys(data).filter((k) => !RESERVED.has(k));
  keys.forEach((key, i) => {
    if (key.length > MAX_KEY || !KEY_RE.test(key)) {
      errors.push(`${where}: bad key shape "${key}" (want <ns>.<feature>.<element>.<state>)`);
    } else if (key.split('.')[0] !== ns) {
      errors.push(`${where}: key "${key}" is outside the "${ns}" namespace`);
    }
    const value = data[key];
    if (typeof value !== 'string') errors.push(`${where}: value of "${key}" must be a string`);
    else if (lang === 'en' && value.length > MAX_EN_VALUE) {
      errors.push(`${where}: en value of "${key}" is over ${MAX_EN_VALUE} chars`);
    }
    if (i > 0 && keys[i - 1] > key) errors.push(`${where}: keys not sorted at "${key}"`);
  });
  return keys;
}

/**
 * @param {string} root repository root
 * @param {string} lang
 * @param {{ source: Map<string, Set<string>>, facts: Map<string, import('../src/platform/i18n/icu-inspect.js').Facts>, errors: string[], warnings: string[] }} st
 * @returns {string | null} summary line
 */
function checkLang(root, lang, st) {
  const { source, errors, warnings } = st;
  const dir = path.join(root, 'locales', lang);
  if (!LANG_RE.test(lang)) errors.push(`locales/${lang}: bad language folder name`);
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json') && f[0] !== '_')
    .sort();
  let count = 0;
  for (const f of files) {
    const ns = f.slice(0, -5);
    const ctx = { where: `locales/${lang}/${f}`, lang, ns };
    if (!NS_RE.test(ns)) errors.push(`${ctx.where}: bad namespace name "${ns}"`);
    const data = readCatalogue(path.join(dir, f), errors);
    if (!data) continue;
    const keys = checkFile(ctx, data, errors);
    const facts = lintMessages(
      { lang, where: ctx.where, data, keys, enFacts: st.facts },
      errors,
      warnings,
    );
    if (lang === 'en') for (const [k, f] of facts) st.facts.set(k, f);
    count += keys.length;
    if (lang === 'en') source.set(ns, new Set(keys));
    else orphans(ctx, keys, source, errors);
  }
  return files.length ? `${lang}: ${files.length} namespace(s), ${count} key(s)` : null;
}

/**
 * @param {string} root repository root
 * @param {Map<string, string>} [owners] namespace -> feature id, from the feature manifests
 * @param {{ scan?: boolean, strictUnused?: boolean }} [opts] scan: check t() call sites under src/ (default on)
 * @returns {{ errors: string[], warnings: string[], summary: string[] }}
 */
export function checkLocales(root, owners = new Map(), opts = {}) {
  const errors = /** @type {string[]} */ ([]);
  const warnings = /** @type {string[]} */ ([]);
  const summary = /** @type {string[]} */ ([]);
  const langs = subdirs(path.join(root, 'locales')).filter(
    (l) => !l.startsWith('_') && l !== 'pseudo',
  );
  checkOwnership(root, owners, errors);
  if (langs.length === 0) {
    summary.push('no locale files found under locales/: nothing to check');
    return { errors, warnings, summary };
  }
  if (!langs.includes('en')) errors.push('locales/en is missing: en is the source language');
  const st = { source: new Map(), facts: new Map(), errors, warnings };
  for (const lang of ['en', ...langs.filter((l) => l !== 'en')]) {
    if (lang === 'en' && !langs.includes('en')) continue;
    const line = checkLang(root, lang, st);
    if (line) summary.push(line);
  }
  if (opts.scan !== false && langs.includes('en') && fs.existsSync(path.join(root, 'src'))) {
    checkUsage(root, st.source, { errors, warnings, strict: Boolean(opts.strictUnused) });
  }
  return { errors, warnings, summary };
}

/**
 * @param {string} root @param {Map<string, Set<string>>} source en keys by namespace
 * @param {{ errors: string[], warnings: string[], strict: boolean }} out
 */
function checkUsage(root, source, { errors, warnings, strict }) {
  const known = new Set([...source.values()].flatMap((s) => [...s]));
  const { calls, dynamic, literals } = scanSource(root);
  for (const c of calls) {
    if (!known.has(c.key)) errors.push(`${c.file}:${c.line}: t("${c.key}") is not in locales/en`);
  }
  for (const d of dynamic) {
    errors.push(`${d.file}:${d.line}: dynamic i18n key: add a "// i18n-key: a.b.c" annotation`);
  }
  for (const k of [...known].sort()) {
    if (!literals.has(k))
      (strict ? errors : warnings).push(`unused key "${k}" (no reference under src/)`);
  }
}

/**
 * @param {FileCtx} ctx
 * @param {string[]} keys
 * @param {Map<string, Set<string>>} source en keys by namespace
 * @param {string[]} errors
 */
function orphans({ where, ns }, keys, source, errors) {
  const known = source.get(ns);
  if (!known) errors.push(`${where}: no en/${ns}.json: en is the source`);
  else for (const k of keys) if (!known.has(k)) errors.push(`${where}: "${k}" is not in en`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = process.cwd();
  const { loadOwners } = await import('./gen-feature-registry.mjs');
  const strictUnused = process.argv.includes('--strict-unused');
  const { errors, warnings, summary } = checkLocales(root, await loadOwners(root), {
    strictUnused,
  });
  console.log('check-i18n: JSON, key shape, ownership, en parity, ICU syntax, plurals, key usage');
  for (const line of summary) console.log(`  ${line}`);
  for (const w of warnings) console.warn(`  warn ${w}`);
  if (errors.length) {
    for (const e of errors) console.error(`  ERROR ${e}`);
    console.error(`check-i18n: ${errors.length} problem(s)`);
    process.exit(1);
  }
  console.log('check-i18n: ok');
}
