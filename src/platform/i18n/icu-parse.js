// ICU MessageFormat subset parser (docs i18n-keys.md section 4). Pure, linear time, no dependencies, Node-loadable.
// Supported: {name}, {n, number|date|time[, ::skeleton]}, plural, selectordinal, select, # in plural,
// allowlisted tags (<b>..</b>, <br/>), term tokens {term.issue.one|lower}, ICU apostrophe quoting.
// Every limit below bounds the work done on hostile input; errors are IcuError, never a hang or a stack overflow.

import { argument, closeTag, openTag } from './icu-args.js';

export const ALLOWED_TAGS = Object.freeze(['b', 'i', 'em', 'strong', 'br', 'a']);
const QUOTE_STARTERS = '{}<';

/** @typedef {{ key: string, body: IcuNode[] }} IcuBranch */
/** @typedef {{ t: 'text'|'arg'|'fmt'|'plural'|'select'|'hash'|'tag'|'term', v?: string, name?: string,
 *   kind?: 'number'|'date'|'time', skel?: string | null, ordinal?: boolean, offset?: number,
 *   branches?: IcuBranch[], children?: IcuNode[], num?: 'one'|'other', lower?: boolean,
 *   form?: string | null }} IcuNode */
/** @typedef {{ maxLength: number, maxDepth: number, maxNodes: number, maxBranches: number,
 *   strictQuotes: boolean }} IcuLimits */

/** @type {IcuLimits} */
export const DEFAULT_LIMITS = Object.freeze({
  maxLength: 5000,
  maxDepth: 8,
  maxNodes: 2000,
  maxBranches: 40,
  strictQuotes: false,
});

export class IcuError extends Error {
  /** @param {string} code @param {string} message @param {number} pos */
  constructor(code, message, pos) {
    super(`${message} (at ${pos})`);
    this.name = 'IcuError';
    this.code = code;
    this.pos = pos;
  }
}

export class Parser {
  /** @param {string} src @param {IcuLimits} lim */
  constructor(src, lim) {
    this.src = src;
    this.lim = lim;
    this.i = 0;
    this.nodes = 0;
  }

  /** @param {string} code @param {string} msg @returns {never} */
  fail(code, msg) {
    throw new IcuError(code, msg, this.i);
  }

  /** @param {IcuNode} node @param {IcuNode[]} out */
  push(node, out) {
    if (++this.nodes > this.lim.maxNodes) this.fail('too_big', 'message has too many nodes');
    out.push(node);
  }

  ws() {
    while (this.i < this.src.length && ' \t\n\r'.includes(this.src[this.i])) this.i += 1;
  }

  /** @param {string} ch */
  expect(ch) {
    this.ws();
    if (this.i >= this.src.length) this.fail('unterminated', `missing "${ch}" at end of message`);
    if (this.src[this.i] !== ch) this.fail('expected', `expected "${ch}"`);
    this.i += 1;
  }

  /** @param {string} stops characters that end the token @returns {string} */
  token(stops) {
    const start = this.i;
    while (this.i < this.src.length && !stops.includes(this.src[this.i])) this.i += 1;
    return this.src.slice(start, this.i).trim();
  }

  /**
   * @param {{ tag: string | null, plural: boolean, depth: number }} ctx
   * @returns {IcuNode[]}
   */
  nodesUntil(ctx) {
    if (ctx.depth > this.lim.maxDepth) this.fail('too_deep', 'messages are nested too deeply');
    const out = /** @type {IcuNode[]} */ ([]);
    const buf = { text: '' };
    while (this.i < this.src.length) {
      if (this.src[this.i] === '}' && ctx.tag === null && ctx.depth > 0) break;
      if (this.step(ctx, out, buf) === 'closed') return out;
    }
    this.flush(out, buf);
    if (ctx.tag !== null) this.fail('unterminated_tag', `missing </${ctx.tag}>`);
    return out;
  }

  /** @param {IcuNode[]} out @param {{ text: string }} buf */
  flush(out, buf) {
    if (buf.text) this.push({ t: 'text', v: buf.text }, out);
    buf.text = '';
  }

  /** @param {{ tag: string | null, plural: boolean, depth: number }} ctx @param {IcuNode[]} out
   * @param {{ text: string }} buf @returns {'closed'|'more'} */
  step(ctx, out, buf) {
    const c = this.src[this.i];
    if (c === "'") buf.text += this.quote(ctx.plural);
    else if (c === '#' && ctx.plural) {
      this.flush(out, buf);
      this.i += 1;
      this.push({ t: 'hash' }, out);
    } else if (c === '{' || c === '}' || c === '<') {
      const r = this.special(c, ctx, out, () => this.flush(out, buf));
      if (r === 'closed') return 'closed';
      if (r === 'text') buf.text += this.src[this.i++];
    } else {
      buf.text += c;
      this.i += 1;
    }
    return 'more';
  }

  /**
   * @param {string} c @param {{ tag: string | null, plural: boolean, depth: number }} ctx
   * @param {IcuNode[]} out @param {() => void} flush
   * @returns {'closed'|'text'|'done'}
   */
  special(c, ctx, out, flush) {
    if (c === '}') this.fail('unmatched_brace', 'unmatched "}"');
    if (c === '{') {
      flush();
      this.push(this.argument(ctx), out);
      return 'done';
    }
    const next = this.src[this.i + 1] ?? '';
    if (next === '/') {
      flush();
      this.closeTag(ctx);
      return 'closed';
    }
    if (!/[A-Za-z]/.test(next)) return 'text';
    flush();
    this.push(this.openTag(ctx), out);
    return 'done';
  }

  /** @param {{ tag: string | null, plural: boolean, depth: number }} ctx */
  argument(ctx) {
    return argument(this, ctx);
  }

  /** @param {{ tag: string | null, plural: boolean, depth: number }} ctx */
  openTag(ctx) {
    return openTag(this, ctx);
  }

  /** @param {{ tag: string | null, plural: boolean, depth: number }} ctx */
  closeTag(ctx) {
    closeTag(this, ctx);
  }

  /** @param {boolean} inPlural @returns {string} */
  quote(inPlural) {
    const next = this.src[this.i + 1];
    if (next === "'") {
      this.i += 2;
      return "'";
    }
    if (next === undefined || !(QUOTE_STARTERS.includes(next) || (inPlural && next === '#'))) {
      this.i += 1;
      return "'";
    }
    this.i += 1;
    let lit = '';
    while (this.i < this.src.length) {
      const c = this.src[this.i++];
      if (c === "'") {
        if (this.src[this.i] !== "'") return lit;
        this.i += 1;
      }
      lit += c;
    }
    if (this.lim.strictQuotes) this.fail('unbalanced_quote', 'unterminated apostrophe quote');
    return lit;
  }
}

/**
 * @param {string} src ICU message
 * @param {Partial<IcuLimits>} [limits]
 * @returns {IcuNode[]}
 * @throws {IcuError} on syntax errors or when a limit is exceeded
 */
export function parse(src, limits) {
  const lim = { ...DEFAULT_LIMITS, ...limits };
  if (typeof src !== 'string') throw new IcuError('not_string', 'message must be a string', 0);
  if (src.length > lim.maxLength) throw new IcuError('too_long', 'message is too long', 0);
  return new Parser(src, lim).nodesUntil({ tag: null, plural: false, depth: 0 });
}
