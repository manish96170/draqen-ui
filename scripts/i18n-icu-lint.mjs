// Message-level checks of check-i18n: ICU syntax, argument parity with en, plural category completeness.
// Rules: docs i18n-keys.md section 21 items 6, 7, 8, 9 and the nesting limit of section 4.
import { IcuError, parse } from '../src/platform/i18n/icu-parse.js';
import { inspect, requiredCategories } from '../src/platform/i18n/icu-inspect.js';

const MAX_NESTING = 3;

/** @typedef {import('../src/platform/i18n/icu-inspect.js').Facts} Facts */

/** @param {string} value @returns {{ facts: Facts } | { error: string }} */
export function analyse(value) {
  try {
    return { facts: inspect(parse(value, { strictQuotes: true, maxLength: 20000 })) };
  } catch (e) {
    return { error: e instanceof IcuError ? `${e.message} [${e.code}]` : String(e) };
  }
}

/** @param {string} what @param {Set<string>} en @param {Set<string>} other @returns {string[]} */
function setDiff(what, en, other) {
  return [
    ...[...en].filter((x) => !other.has(x)).map((x) => `${what} ${x} is missing`),
    ...[...other].filter((x) => !en.has(x)).map((x) => `${what} ${x} is not in en`),
  ];
}

/** @param {Facts} en @param {Facts} other @returns {string[]} */
function parity(en, other) {
  const out = [];
  for (const [name, type] of en.args) {
    const got = other.args.get(name);
    if (got !== undefined && got !== type)
      out.push(`argument {${name}} is "${got}", en has "${type}"`);
  }
  out.push(
    ...setDiff(
      'argument',
      new Set([...en.args.keys()].map((k) => `{${k}}`)),
      new Set([...other.args.keys()].map((k) => `{${k}}`)),
    ),
  );
  out.push(
    ...setDiff(
      'tag',
      new Set([...en.tags].map((t) => `<${t}>`)),
      new Set([...other.tags].map((t) => `<${t}>`)),
    ),
  );
  out.push(
    ...setDiff(
      'term token',
      new Set([...en.terms].map((t) => `{term.${t}}`)),
      new Set([...other.terms].map((t) => `{term.${t}}`)),
    ),
  );
  return out;
}

/** @param {string} lang @param {Facts} facts @returns {{ errors: string[], warnings: string[] }} */
function plurals(lang, facts) {
  const errors = [];
  const warnings = [];
  for (const p of facts.plurals) {
    let need;
    try {
      need = requiredCategories(lang, p.ordinal);
    } catch {
      return { errors: [`"${lang}" is not a valid language tag for plural rules`], warnings };
    }
    const have = p.selectors.filter((s) => s[0] !== '=');
    const missing = need.filter((c) => !have.includes(c));
    const extra = have.filter((c) => !need.includes(c));
    if (missing.length) errors.push(`{${p.name}} plural needs ${missing.join(', ')} for "${lang}"`);
    if (extra.length)
      warnings.push(`{${p.name}} plural has ${extra.join(', ')}, unused by "${lang}"`);
  }
  return { errors, warnings };
}

/**
 * @param {{ lang: string, where: string, data: Record<string, unknown>, keys: string[],
 *   enFacts: Map<string, Facts> }} ctx enFacts: key -> facts of the en message
 * @param {string[]} errors @param {string[]} warnings
 * @returns {Map<string, Facts>} facts per key (used as the en reference when lang is en)
 */
export function lintMessages(ctx, errors, warnings) {
  const facts = new Map();
  for (const key of ctx.keys) {
    const value = ctx.data[key];
    if (typeof value !== 'string') continue;
    const at = `${ctx.where}: "${key}"`;
    const r = analyse(value);
    if ('error' in r) {
      errors.push(`${at}: ICU syntax: ${r.error}`);
      continue;
    }
    facts.set(key, r.facts);
    if (r.facts.nesting > MAX_NESTING)
      errors.push(`${at}: plural/select nested deeper than ${MAX_NESTING}`);
    const p = plurals(ctx.lang, r.facts);
    errors.push(...p.errors.map((m) => `${at}: ${m}`));
    warnings.push(...p.warnings.map((m) => `${at}: ${m}`));
    const en = ctx.lang === 'en' ? undefined : ctx.enFacts.get(key);
    if (en) errors.push(...parity(en, r.facts).map((m) => `${at}: ${m}`));
  }
  return facts;
}
