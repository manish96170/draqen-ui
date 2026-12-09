// Argument, plural/select and tag grammar of the ICU subset. Used by icu-parse.js (kept apart for file size).
import { parseSkeleton } from './icu-skeleton.js';

const NAME_RE = /^(?:[A-Za-z_][A-Za-z0-9_]*|\d+)$/;
const TERM_RE = /^term\.([a-z][a-z0-9_]*)\.(one|other)(\|lower)?(?:@([a-z]+))?$/;
const CATEGORIES = new Set(['zero', 'one', 'two', 'few', 'many', 'other']);
const SELECT_KEY_RE = /^[A-Za-z0-9_-]{1,40}$/;
/** Rich-text tags, aligned to i18n-keys.md section 4 (`link` renders an anchor whose href comes from code). */
export const ALLOWED_TAGS = Object.freeze(['b', 'i', 'code', 'link', 'kbd']);
const TAGS = new Set(ALLOWED_TAGS);

/** @typedef {import('./icu-parse.js').IcuNode} IcuNode */
/** @typedef {import('./icu-parse.js').IcuBranch} IcuBranch */
/** @typedef {import('./icu-parse.js').Parser} Parser */
/** @typedef {{ tag: string | null, plural: boolean, depth: number }} Ctx */

/** @param {Parser} p @param {Ctx} ctx @returns {IcuNode} parses from the opening brace */
export function argument(p, ctx) {
  p.i += 1;
  p.ws();
  const raw = p.token(',}');
  if (p.i >= p.src.length) p.fail('unterminated', 'missing "}" at end of message');
  const term = TERM_RE.exec(raw);
  if (term) {
    p.expect('}');
    return {
      t: 'term',
      name: term[1],
      num: /** @type {'one'|'other'} */ (term[2]),
      lower: Boolean(term[3]),
      form: term[4] ?? null,
    };
  }
  if (!NAME_RE.test(raw)) p.fail('bad_name', `bad argument name "${raw.slice(0, 30)}"`);
  p.ws();
  if (p.src[p.i] === '}') {
    p.i += 1;
    return { t: 'arg', name: raw };
  }
  p.expect(',');
  p.ws();
  const type = p.token(',} \t\n\r');
  if (type === 'number' || type === 'date' || type === 'time') return formatted(p, raw, type);
  if (type === 'plural' || type === 'selectordinal' || type === 'select') {
    return choice(p, ctx, raw, type);
  }
  return p.fail('bad_type', `unknown argument type "${type.slice(0, 30)}"`);
}

/** @param {Parser} p @param {string} name @param {'number'|'date'|'time'} kind @returns {IcuNode} */
function formatted(p, name, kind) {
  p.ws();
  let skel = null;
  if (p.src[p.i] === ',') {
    p.i += 1;
    p.ws();
    const s = p.token('}');
    if (!s.startsWith('::') || s.length < 3) {
      p.fail('custom_style', 'only skeletons ({n, number, ::percent}) are allowed, not patterns');
    }
    skel = s.slice(2);
    if (!parseSkeleton(kind, skel))
      p.fail('bad_skeleton', `unsupported skeleton "${skel.slice(0, 40)}"`);
  }
  p.expect('}');
  return { t: 'fmt', name, kind, skel };
}

/** @param {Parser} p @param {Ctx} ctx @param {string} name @param {'plural'|'selectordinal'|'select'} type @returns {IcuNode} */
function choice(p, ctx, name, type) {
  const isPlural = type !== 'select';
  p.ws();
  p.expect(',');
  p.ws();
  let offset = 0;
  if (isPlural && p.src.startsWith('offset:', p.i)) {
    p.i += 7;
    const n = p.token(' \t\n\r{=');
    if (!/^\d{1,6}$/.test(n)) p.fail('bad_offset', 'bad plural offset');
    offset = Number(n);
  }
  const branches = readBranches(p, ctx, isPlural);
  if (!branches.some((b) => b.key === 'other'))
    p.fail('missing_other', `"${name}" needs an "other" branch`);
  p.expect('}');
  return isPlural
    ? { t: 'plural', name, ordinal: type === 'selectordinal', offset, branches }
    : { t: 'select', name, branches };
}

/** @param {Parser} p @param {Ctx} ctx @param {boolean} isPlural @returns {IcuBranch[]} */
function readBranches(p, ctx, isPlural) {
  /** @type {IcuBranch[]} */
  const out = [];
  for (;;) {
    p.ws();
    if (p.i >= p.src.length) p.fail('unterminated', 'missing "}" at end of message');
    if (p.src[p.i] === '}') return out;
    const key = p.token(' \t\n\r{}');
    const ok = isPlural ? /^=\d{1,9}$/.test(key) || CATEGORIES.has(key) : SELECT_KEY_RE.test(key);
    if (!ok) p.fail('bad_selector', `bad branch selector "${key.slice(0, 30)}"`);
    if (out.some((b) => b.key === key)) p.fail('duplicate_selector', `duplicate branch "${key}"`);
    if (out.length >= p.lim.maxBranches) p.fail('too_many_branches', 'too many branches');
    p.expect('{');
    const plural = isPlural || ctx.plural;
    out.push({ key, body: p.nodesUntil({ tag: null, plural, depth: ctx.depth + 1 }) });
    p.expect('}');
  }
}

/** @param {Parser} p @param {Ctx} ctx @returns {IcuNode} parses from "<" */
export function openTag(p, ctx) {
  p.i += 1;
  const name = p.token('> /\t\n\r');
  if (!TAGS.has(name)) p.fail('bad_tag', `tag <${name.slice(0, 20)}> is not allowed`);
  p.ws();
  const selfClosing = p.src[p.i] === '/';
  if (selfClosing) p.i += 1;
  else if (p.src[p.i] !== '>') p.fail('tag_attributes', 'tags cannot have attributes');
  p.expect('>');
  if (selfClosing) p.fail('bad_tag', `<${name}/> cannot self-close`);
  const children = p.nodesUntil({ tag: name, plural: ctx.plural, depth: ctx.depth + 1 });
  return { t: 'tag', name, children };
}

/** @param {Parser} p @param {Ctx} ctx consumes "</name>" */
export function closeTag(p, ctx) {
  p.i += 2;
  const name = p.token('>');
  p.expect('>');
  if (ctx.tag !== name) p.fail('mismatched_tag', `unexpected </${name.slice(0, 20)}>`);
}
