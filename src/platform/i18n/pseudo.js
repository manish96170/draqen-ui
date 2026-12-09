// Pseudo-locale generator (i18n-keys.md section 11): en-XA accented and +40% long, en-XL +100% long,
// ar-XB pseudo-RTL. Only plain text nodes are changed: ICU arguments, plural/select structure, tags and
// term tokens survive, so a pseudo catalogue parses exactly like the source.
import { parse } from './icu-parse.js';

const ACCENTS = /** @type {Record<string, string>} */ ({
  a: 'á',
  b: 'ƀ',
  c: 'ç',
  d: 'ð',
  e: 'é',
  f: 'ƒ',
  g: 'ĝ',
  h: 'ĥ',
  i: 'í',
  j: 'ĵ',
  k: 'ķ',
  l: 'ľ',
  m: 'ɱ',
  n: 'ñ',
  o: 'ö',
  p: 'þ',
  q: 'ǫ',
  r: 'ŕ',
  s: 'š',
  t: 'ţ',
  u: 'ü',
  v: 'ṽ',
  w: 'ŵ',
  x: 'ẋ',
  y: 'ý',
  z: 'ž',
  A: 'Á',
  B: 'Ɓ',
  C: 'Ç',
  D: 'Ð',
  E: 'É',
  F: 'Ƒ',
  G: 'Ĝ',
  H: 'Ĥ',
  I: 'Í',
  J: 'Ĵ',
  K: 'Ķ',
  L: 'Ľ',
  M: 'Ṁ',
  N: 'Ñ',
  O: 'Ö',
  P: 'Þ',
  Q: 'Ǫ',
  R: 'Ŕ',
  S: 'Š',
  T: 'Ţ',
  U: 'Ü',
  V: 'Ṽ',
  W: 'Ŵ',
  X: 'Ẋ',
  Y: 'Ý',
  Z: 'Ž',
});
const RLO = '\u202E';
const PDF = '\u202C';

/** @param {string} s @returns {string} ICU-quoted literal text */
const quote = (s) => s.replace(/'/g, "''").replace(/([{}<#])/g, "'$1'");

/** @param {string} s @param {'en-XA'|'en-XL'|'ar-XB'} kind @returns {string} */
function mapText(s, kind) {
  if (kind === 'ar-XB') return s;
  if (kind === 'en-XL') return s;
  return s.replace(/[A-Za-z]/g, (c) => ACCENTS[c]);
}

/** @param {import('./icu-parse.js').IcuNode[]} nodes @param {'en-XA'|'en-XL'|'ar-XB'} kind @returns {string} */
function emit(nodes, kind) {
  let out = '';
  for (const n of nodes) out += emitNode(n, kind);
  return out;
}

/** @param {import('./icu-parse.js').IcuNode} n @param {'en-XA'|'en-XL'|'ar-XB'} kind @returns {string} */
function emitNode(n, kind) {
  if (n.t === 'text') return quote(mapText(/** @type {string} */ (n.v), kind));
  if (n.t === 'hash') return '#';
  if (n.t === 'arg') return `{${n.name}}`;
  if (n.t === 'term') {
    return `{term.${n.name}.${n.num}${n.lower ? '|lower' : ''}${n.form ? `@${n.form}` : ''}}`;
  }
  if (n.t === 'fmt') return `{${n.name}, ${n.kind}${n.skel ? `, ::${n.skel}` : ''}}`;
  if (n.t === 'tag') return emitTag(n, kind);
  return emitChoice(n, kind);
}

/** @param {import('./icu-parse.js').IcuNode} n @param {'en-XA'|'en-XL'|'ar-XB'} kind @returns {string} */
function emitTag(n, kind) {
  return n.name === 'br' ? '<br/>' : `<${n.name}>${emit(n.children ?? [], kind)}</${n.name}>`;
}

/** @param {import('./icu-parse.js').IcuNode} n @param {'en-XA'|'en-XL'|'ar-XB'} kind @returns {string} */
function emitChoice(n, kind) {
  const branches = (n.branches ?? []).map((b) => `${b.key} {${emit(b.body, kind)}}`).join(' ');
  if (n.t === 'select') return `{${n.name}, select, ${branches}}`;
  const off = n.offset ? ` offset:${n.offset}` : '';
  return `{${n.name}, ${n.ordinal ? 'selectordinal' : 'plural'},${off} ${branches}}`;
}

/** @param {import('./icu-parse.js').IcuNode[]} nodes @returns {string} literal words, first/other branch only */
function textOf(nodes) {
  let out = '';
  for (const n of nodes) {
    if (n.t === 'text') out += n.v;
    else if (n.t === 'tag') out += textOf(n.children ?? []);
    else if (n.branches)
      out += textOf((n.branches.find((b) => b.key === 'other') ?? n.branches[0]).body);
  }
  return out;
}

/** @param {string} message ICU source @param {'en-XA'|'en-XL'|'ar-XB'} kind @returns {string} */
export function pseudoMessage(message, kind) {
  const nodes = parse(message);
  const body = emit(nodes, kind);
  if (kind === 'ar-XB') return `${RLO}${body}${PDF}`;
  if (kind === 'en-XL') return `[${body}${quote(` ${textOf(nodes)}`)}]`;
  return `[${body}${'~'.repeat(Math.ceil([...message].length * 0.4))}]`;
}

/** @param {Record<string, unknown>} catalog @param {string} kind @returns {Record<string, string>} */
export function pseudoCatalog(catalog, kind) {
  /** @type {Record<string, string>} */
  const out = {};
  for (const [k, v] of Object.entries(catalog)) {
    if (k[0] === '$' || typeof v !== 'string') continue;
    try {
      out[k] = pseudoMessage(v, /** @type {'en-XA'|'en-XL'|'ar-XB'} */ (kind));
    } catch {
      out[k] = `[${k}]`;
    }
  }
  return out;
}
