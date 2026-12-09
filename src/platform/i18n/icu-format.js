// Evaluates a parsed ICU message to parts. Plain text only: arguments are never interpreted as markup.
import { parseSkeleton } from './icu-skeleton.js';

/** @typedef {import('./icu-parse.js').IcuNode} IcuNode */
/** @typedef {string | { tag: string, children: Part[] }} Part */
/** @typedef {{ number(n: number | bigint, o?: Intl.NumberFormatOptions): string,
 *   date(d: Date, o: Intl.DateTimeFormatOptions): string,
 *   category(n: number, ordinal: boolean): string }} MessageFormats */
/** @typedef {{ formats: MessageFormats, locale: string,
 *   term?: (name: string, num: 'one'|'other', form: string | null) => string }} Env */
/** @typedef {Record<string, unknown>} Params */

export class FormatError extends Error {
  /** @param {string} code @param {string} message */
  constructor(code, message) {
    super(message);
    this.name = 'FormatError';
    this.code = code;
  }
}

/** @param {Params} params @param {string} name @returns {unknown} */
function param(params, name) {
  if (!Object.hasOwn(params, name))
    throw new FormatError('missing_param', `missing argument "${name}"`);
  return params[name];
}

/** @param {unknown} v @param {string} name @returns {number} */
function asNumber(v, name) {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  if (typeof n !== 'number' || Number.isNaN(n))
    throw new FormatError('bad_param', `"${name}" must be a number`);
  return n;
}

/** @param {unknown} v @param {string} name @returns {Date} */
function asDate(v, name) {
  const d = v instanceof Date ? v : new Date(/** @type {number | string} */ (v));
  if (
    !(typeof v === 'number' || typeof v === 'string' || v instanceof Date) ||
    Number.isNaN(d.getTime())
  ) {
    throw new FormatError('bad_param', `"${name}" must be a date`);
  }
  return d;
}

/** @param {IcuNode} node @param {Params} params @param {Env} env @param {number | null} hash @returns {Part[]} */
function choose(node, params, env, hash) {
  const raw = param(params, /** @type {string} */ (node.name));
  const branches = /** @type {NonNullable<IcuNode['branches']>} */ (node.branches);
  let key = '';
  /** @type {number} */
  let shown = 0;
  if (node.t === 'select') key = String(raw);
  else {
    const n = asNumber(raw, /** @type {string} */ (node.name));
    shown = n - (node.offset ?? 0);
    key = branches.some((b) => b.key === `=${n}`)
      ? `=${n}`
      : env.formats.category(shown, Boolean(node.ordinal));
  }
  const hit = branches.find((b) => b.key === key) ?? branches.find((b) => b.key === 'other');
  return run(/** @type {IcuNode[]} */ (hit?.body), params, env, node.t === 'select' ? hash : shown);
}

/** @param {IcuNode} node @param {Params} params @param {Env} env @returns {string} */
function leaf(node, params, env) {
  const name = /** @type {string} */ (node.name);
  if (node.t === 'arg') return String(param(params, name));
  if (node.t === 'term') {
    const raw = env.term
      ? env.term(name, /** @type {'one'|'other'} */ (node.num), node.form ?? null)
      : name;
    return node.lower ? raw.toLocaleLowerCase(env.locale) : raw;
  }
  const kind = /** @type {'number'|'date'|'time'} */ (node.kind);
  const opts = parseSkeleton(kind, node.skel ?? null) ?? {};
  const v = param(params, name);
  if (kind === 'number') return env.formats.number(asNumber(v, name), opts);
  return env.formats.date(asDate(v, name), opts);
}

/** @param {IcuNode[]} nodes @param {Params} params @param {Env} env @param {number | null} hash @returns {Part[]} */
function run(nodes, params, env, hash) {
  /** @type {Part[]} */
  const out = [];
  for (const node of nodes) {
    if (node.t === 'text') out.push(/** @type {string} */ (node.v));
    else if (node.t === 'hash') out.push(env.formats.number(hash ?? 0));
    else if (node.t === 'tag') {
      out.push({
        tag: /** @type {string} */ (node.name),
        children: run(node.children ?? [], params, env, hash),
      });
    } else if (node.t === 'plural' || node.t === 'select')
      out.push(...choose(node, params, env, hash));
    else out.push(leaf(node, params, env));
  }
  return out;
}

/**
 * @param {IcuNode[]} nodes @param {Params} params @param {Env} env
 * @returns {Part[]}
 * @throws {FormatError} on a missing or mistyped argument
 */
export function evaluate(nodes, params, env) {
  return run(nodes, params ?? {}, env, null);
}

/** @param {Part[]} parts @returns {string} tags dropped, <br/> becomes a newline */
export function toText(parts) {
  let out = '';
  for (const p of parts) {
    if (typeof p === 'string') out += p;
    else out += p.tag === 'br' ? '\n' : toText(p.children);
  }
  return out;
}
