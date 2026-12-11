// @ts-check
// Lightweight static import graph over the tracked files (no bundler, no dependencies).
import path from 'node:path';
import { SCANNED, isSpec } from './rules.mjs';

const EXTENSIONS = ['', '.js', '.jsx', '.mjs', '.json', '.css'];
const IMPORT_RE = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)(['"`])([^'"`\n]+)\1/g;

/** @param {string} glob */
function globToRegExp(glob) {
  const body = glob
    .split('**')
    .map((part) =>
      part
        .replace(/[.+^${}()|[\]\\]/g, '\\$&')
        .replace(/\*/g, '[^/]*')
        .replace(/\?/g, '[^/]'),
    )
    .join('.*');
  return new RegExp('^' + body + '$');
}

/** The module specifiers of a source text (comment lines removed). @param {string} code */
function specifiersOf(code) {
  const found = new Set();
  for (const m of code.matchAll(IMPORT_RE)) found.add(m[2]);
  for (const m of code.matchAll(/['"`](\/src\/[\w@./-]+)/g)) found.add(m[1]);
  return found;
}

/**
 * Resolves a specifier to a tracked file: a path, `external` (a package) or null (unresolved).
 * @param {Set<string>} universe @param {string} spec @param {string} from
 */
function resolveSpec(universe, spec, from) {
  const clean = spec.split(/[?#]/)[0];
  let base;
  if (clean.startsWith('@/')) base = 'src/' + clean.slice(2);
  else if (clean.startsWith('/')) base = clean.slice(1);
  else if (clean.startsWith('.')) base = path.posix.join(path.posix.dirname(from), clean);
  else return 'external';
  const candidates = [...EXTENSIONS.map((e) => base + e), base + '/index.js', base + '/index.jsx'];
  return candidates.find((c) => universe.has(c)) ?? null;
}

/**
 * Import graph of the scanned files: importers.get(x) holds the files that import x. `incomplete` lists what the scan
 * could not resolve inside src (a computed import, a missing target); selection by graph is unsafe then.
 * @param {string[]} files every tracked file
 * @param {(p: string) => string} read
 */
export function buildGraph(files, read) {
  const universe = new Set(files);
  /** @type {Map<string, Set<string>>} */
  const importers = new Map();
  /** @type {string[]} */
  const incomplete = [];
  const link = (/** @type {string} */ from, /** @type {string} */ to) => {
    if (!importers.has(to)) importers.set(to, new Set());
    /** @type {Set<string>} */ (importers.get(to)).add(from);
  };
  // Only the shipped graph (src) must be complete: e2e specs import dynamically inside the page with paths that the
  // `/src/...` literal scan already captures, and scripts and tools are FULL by rule.
  const note = (/** @type {string} */ file, /** @type {string} */ msg) => {
    if (file.startsWith('src/')) incomplete.push(`${file}: ${msg}`);
  };
  const fixtures = files.filter((f) => f.startsWith('e2e/fixtures/'));
  for (const file of files.filter((f) => SCANNED.test(f))) {
    const code = read(file)
      .split('\n')
      .filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
      .join('\n');
    for (const spec of specifiersOf(code)) linkSpec({ universe, link, note, file, spec });
    if (/\bimport\s*\(\s*[^'"`\s)]/.test(code)) note(file, 'computed dynamic import');
    for (const m of code.matchAll(/import\.meta\.glob\(\s*(\[[^\]]*\]|['"`][^'"`]+['"`])/g)) {
      for (const g of m[1].matchAll(/['"`]([^'"`]+)['"`]/g)) {
        const re = globToRegExp(g[1].replace(/^\//, ''));
        for (const f of files) if (re.test(f)) link(file, f);
      }
    }
    if (isSpec(file))
      for (const f of fixtures) if (code.includes(path.posix.basename(f))) link(file, f);
  }
  return { importers, incomplete };
}

/**
 * @param {{universe: Set<string>, link: (a: string, b: string) => void, note: (f: string, m: string) => void, file: string, spec: string}} c
 */
function linkSpec({ universe, link, note, file, spec }) {
  if (spec.includes('${')) return note(file, `computed import \`${spec}\``);
  const to = resolveSpec(universe, spec, file);
  if (to === 'external') return;
  if (to) return link(file, to);
  if (/^\.|^@\//.test(spec) && !/\.generated\./.test(spec))
    note(file, `unresolved import \`${spec}\``);
}

/**
 * Transitive importers of the given files, themselves included.
 * @param {Map<string, Set<string>>} importers @param {Iterable<string>} start
 */
export function impactedBy(importers, start) {
  const seen = new Set(start);
  const queue = [...seen];
  while (queue.length) {
    for (const up of importers.get(/** @type {string} */ (queue.pop())) ?? []) {
      if (!seen.has(up)) {
        seen.add(up);
        queue.push(up);
      }
    }
  }
  return seen;
}
