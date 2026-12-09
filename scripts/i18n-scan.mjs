// Conservative static scan of src/ for catalogue keys used in code (docs i18n-keys.md section 21 items 3, 4).
// Literal keys only: t('a.b.c'), x.t('a.b.c'), x.rich('a.b.c'), x.parts('a.b.c'). A dynamic key needs an
// annotation on the same or the previous line:  // i18n-key: errors.not_found.message, errors.gone.message
// A key that appears as any quoted literal in src (for example labelKey in a manifest) counts as used.
import fs from 'node:fs';
import path from 'node:path';

const CALL_RE = /(?<![\w$.])t\(|\.(?:t|rich|parts)\(/g;
const LITERAL_KEY_RE = /(['"`])([a-z][a-z0-9_]*(?:\.[a-z0-9_]+){2,4})\1/g;
const ANNOTATION_RE = /\/\/\s*i18n-key:\s*([a-z0-9_.,\s]+)/;
const SKIP_FILE = /\.(test|stories|spec)\.[jt]sx?$|index\.generated\.js$/;

/** @param {string} dir @returns {string[]} */
function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) return d.name === 'node_modules' ? [] : walk(p);
    return /\.(js|jsx|mjs)$/.test(d.name) && !SKIP_FILE.test(d.name) ? [p] : [];
  });
}

/** @param {string} line @returns {boolean} comment-only lines (JSDoc, // notes) are not call sites */
const isComment = (line) => /^\s*(\/\/|\*|\/\*)/.test(line);

/** @param {string} line @param {number} from index just after "(" @returns {string | null} literal key or null if dynamic */
function firstArg(line, from) {
  const rest = line.slice(from).trimStart();
  const q = rest[0];
  if (q !== "'" && q !== '"' && q !== '`') return null;
  const end = rest.indexOf(q, 1);
  if (end < 0) return null;
  const lit = rest.slice(1, end);
  return lit.includes('${') ? null : lit;
}

/** @param {string[]} lines @param {number} i @returns {string[]} keys named by a `// i18n-key:` note */
function annotationsAt(lines, i) {
  const note = ANNOTATION_RE.exec(lines[i]) ?? ANNOTATION_RE.exec(lines[i - 1] ?? '');
  return (note?.[1] ?? '').split(/[,\s]+/).filter(Boolean);
}

/**
 * @param {{ lines: string[], rel: string, runtime: boolean }} f
 * @param {{ calls: { key: string, file: string, line: number }[], dynamic: { file: string, line: number }[],
 *   literals: Set<string> }} out
 */
function scanFile({ lines, rel, runtime }, out) {
  lines.forEach((text, i) => {
    const annotated = annotationsAt(lines, i);
    for (const k of annotated) out.literals.add(k);
    if (isComment(text)) return;
    for (const m of text.matchAll(LITERAL_KEY_RE)) out.literals.add(m[2]);
    if (runtime) return;
    for (const m of text.matchAll(CALL_RE)) {
      const key = firstArg(text, (m.index ?? 0) + m[0].length);
      const at = { file: rel, line: i + 1 };
      if (key !== null) out.calls.push({ key, ...at });
      else if (annotated.length === 0) out.dynamic.push(at);
      else for (const k of annotated) out.calls.push({ key: k, ...at });
    }
  });
}

/**
 * @param {string} root repository root
 * @returns {{ calls: { key: string, file: string, line: number }[], dynamic: { file: string, line: number }[],
 *   literals: Set<string> }}
 */
export function scanSource(root) {
  const out = { calls: [], dynamic: [], literals: new Set(/** @type {string[]} */ ([])) };
  const i18nDir = path.join(root, 'src', 'platform', 'i18n') + path.sep;
  for (const file of walk(path.join(root, 'src'))) {
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    const rel = path.relative(root, file).split(path.sep).join('/');
    scanFile({ lines, rel, runtime: file.startsWith(i18nDir) }, out);
  }
  return out;
}
