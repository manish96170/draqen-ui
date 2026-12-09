// Static facts about a parsed message, for check-i18n and tests: arguments, tags, term tokens, plural
// categories and nesting depth. Pure.

/** @typedef {import('./icu-parse.js').IcuNode} IcuNode */
/** @typedef {{ args: Map<string, string>, tags: Set<string>, terms: Set<string>,
 *   plurals: { name: string, ordinal: boolean, selectors: string[] }[], nesting: number }} Facts */

/** @param {IcuNode[]} nodes @param {Facts} f @param {number} depth */
function walk(nodes, f, depth) {
  for (const n of nodes) {
    f.nesting = Math.max(f.nesting, depth);
    if (n.t === 'tag') {
      f.tags.add(/** @type {string} */ (n.name));
      walk(n.children ?? [], f, depth);
    } else if (n.t === 'term') f.terms.add(`${n.name}.${n.num}${n.lower ? '|lower' : ''}`);
    else if (n.t === 'arg') f.args.set(/** @type {string} */ (n.name), 'arg');
    else if (n.t === 'fmt')
      f.args.set(/** @type {string} */ (n.name), /** @type {string} */ (n.kind));
    else if (n.t === 'plural' || n.t === 'select') choice(n, f, depth + 1);
  }
}

/** @param {IcuNode} n @param {Facts} f @param {number} depth */
function choice(n, f, depth) {
  const name = /** @type {string} */ (n.name);
  const type = n.t === 'select' ? 'select' : n.ordinal ? 'selectordinal' : 'plural';
  f.args.set(name, type);
  const branches = n.branches ?? [];
  if (n.t === 'plural') {
    f.plurals.push({ name, ordinal: Boolean(n.ordinal), selectors: branches.map((b) => b.key) });
  }
  f.nesting = Math.max(f.nesting, depth);
  for (const b of branches) walk(b.body, f, depth);
}

/** @param {IcuNode[]} nodes @returns {Facts} */
export function inspect(nodes) {
  /** @type {Facts} */
  const f = { args: new Map(), tags: new Set(), terms: new Set(), plurals: [], nesting: 0 };
  walk(nodes, f, 0);
  return f;
}

const ORDER = ['zero', 'one', 'two', 'few', 'many', 'other'];

/**
 * Plural categories a language needs, from CLDR through the engine (D: section 14).
 * @param {string} lang @param {boolean} ordinal @returns {string[]} @throws {RangeError} on an invalid tag
 */
export function requiredCategories(lang, ordinal) {
  const have = new Intl.PluralRules(lang, {
    type: ordinal ? 'ordinal' : 'cardinal',
  }).resolvedOptions().pluralCategories;
  return ORDER.filter((c) => /** @type {string[]} */ (have).includes(c));
}
