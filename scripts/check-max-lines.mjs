// `npm run check:max-lines`: file length limits (blank lines and comment-only lines do not count).
// Biome has no per-file line limit, so this carries the per-path limits.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const IGNORED_DIRS = new Set([
  'node_modules',
  'dist',
  'coverage',
  'playwright-report',
  'dist-shortcuts',
  'dist-i18n',
  'tmp',
  'egm-review',
  '.git',
]);
const IGNORED_FILES = new Set(['src/features/index.generated.js']);
const LOOSE = [
  /\.test\.jsx?$/,
  /\.testkit\.jsx?$/,
  /\.stories\.jsx$/,
  /^e2e\//,
  /^scripts\//,
  /^tools\//,
  /(^|\/)[^/]*\.config\.js$/,
];

/** Later rules win, as in the former ESLint config. @param {string} rel posix path @returns {number} */
export function limitFor(rel) {
  let max = 150;
  if (/^src\/(.*\/)?use[^/]*\.js$/.test(rel)) max = 100;
  if (rel.startsWith('src/ui-kit/')) max = 200;
  if (LOOSE.some((re) => re.test(rel))) max = 300;
  return max;
}

/** Lines that hold at least one token: blank and comment-only lines are skipped. @param {string} text @param {string} name @returns {number} */
export function countLines(text, name = 'x.jsx') {
  const sf = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  const used = new Set();
  /** @param {ts.Node} n */
  const visit = (n) => {
    if (n.kind >= ts.SyntaxKind.FirstJSDocNode && n.kind <= ts.SyntaxKind.LastJSDocNode) return;
    const kids = n.getChildren(sf);
    if (kids.length === 0) {
      if (n.kind === ts.SyntaxKind.EndOfFileToken) return;
      if (ts.isJsxText(n) && n.containsOnlyTriviaWhiteSpaces) return;
      const from = sf.getLineAndCharacterOfPosition(n.getStart(sf)).line;
      const to = sf.getLineAndCharacterOfPosition(n.getEnd()).line;
      for (let l = from; l <= to; l++) used.add(l);
      return;
    }
    kids.forEach(visit);
  };
  visit(sf);
  return used.size;
}

/** @param {string} dir @param {string} root @returns {string[]} posix paths relative to root */
export function sourceFiles(dir, root = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const abs = path.join(dir, e.name);
    const rel = path.relative(root, abs).split(path.sep).join('/');
    if (e.isDirectory()) return IGNORED_DIRS.has(e.name) ? [] : sourceFiles(abs, root);
    return /\.(m?jsx?)$/.test(e.name) && !IGNORED_FILES.has(rel) ? [rel] : [];
  });
}

/** @param {string} root @returns {string[]} one message per file over its limit */
export function findViolations(root) {
  return sourceFiles(root).flatMap((rel) => {
    const max = limitFor(rel);
    const n = countLines(fs.readFileSync(path.join(root, rel), 'utf8'), rel);
    return n > max ? [`${rel}: ${n} lines, limit ${max}`] : [];
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = findViolations(process.cwd());
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log('max-lines ok');
}
