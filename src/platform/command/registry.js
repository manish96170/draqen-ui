// Command source registry (F26 9.9). Sources produce commands for a query; the registry filters them by
// permission, ranks them by fuzzy score and honours prefix modes (`i foo` asks only the source with prefix `i`).
// Pure, no React.
import { fuzzyScore } from './fuzzy.js';

/**
 * @typedef {{ id: string, title: string, subtitle?: string, keywords?: string[], section?: string,
 *   shortcut?: string, atom?: string, entitlement?: string, kind?: 'action' | 'nav' | 'entity' | 'pref',
 *   when?: (ctx: CommandContext) => boolean,
 *   perform: (ctx: CommandContext, helpers: { close: () => void }) => void | Promise<void> }} Command
 * @typedef {{ t: (key: string, params?: Record<string, unknown>) => string,
 *   can: (atom: string) => boolean, entitled: (entitlement: string) => boolean,
 *   route?: string, signal?: AbortSignal, [extra: string]: unknown }} CommandContext
 * @typedef {{ id: string, priority?: number, prefix?: string,
 *   items: (query: string, ctx: CommandContext) => Command[] | Promise<Command[]> }} CommandSource
 * @typedef {Command & { score: number, sourceId: string }} Ranked
 */

const PREFIX = /^(\S)\s+(.*)$/s;
const KEYWORD_WEIGHT = 0.6;

/** @param {Command} c @param {CommandContext} ctx */
const allowed = (c, ctx) =>
  (!c.atom || ctx.can(c.atom)) &&
  (!c.entitlement || ctx.entitled(c.entitlement)) &&
  c.when?.(ctx) !== false;

/** @param {Command} c @param {string} query @returns {number} */
function score(c, query) {
  if (!query.trim()) return 1;
  let best = fuzzyScore(query, c.title);
  for (const k of c.keywords ?? []) {
    const s = fuzzyScore(query, k);
    if (s > 0) best = Math.max(best, s * KEYWORD_WEIGHT);
  }
  return best;
}

/** @param {Map<string, CommandSource>} sources @param {CommandSource} source */
function checkSource(sources, source) {
  if (!source?.id || typeof source.items !== 'function') throw new Error('invalid command source');
  if (sources.has(source.id)) throw new Error(`duplicate command source "${source.id}"`);
  if (source.prefix !== undefined && !/^\S$/.test(source.prefix)) {
    throw new Error(`command source "${source.id}": prefix must be one character`);
  }
  const clash = [...sources.values()].find((s) => source.prefix && s.prefix === source.prefix);
  if (clash) throw new Error(`command prefix "${source.prefix}" is used by "${clash.id}"`);
}

/** @param {Map<string, CommandSource>} sources @param {string} input @returns {{ source: CommandSource | null, query: string }} */
function route(sources, input) {
  const m = PREFIX.exec(input);
  const source = m && [...sources.values()].find((s) => s.prefix === m[1]);
  return source ? { source, query: m[2] } : { source: null, query: input };
}

/** @param {Ranked[]} list */
const rank = (list) =>
  list
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));

/** @param {CommandSource} s @param {Command[]} cmds @param {string} q @param {CommandContext} ctx @returns {Ranked[]} */
const take = (s, cmds, q, ctx) =>
  cmds
    .filter((c) => allowed(c, ctx))
    .map((c) => ({ ...c, sourceId: s.id, score: score(c, q) + (s.priority ?? 0) / 1e6 }));

/**
 * Synchronous sources answer in `items`; slower ones arrive in `later`, which resolves with the full
 * ranked list (or is null when every source was synchronous).
 * @param {Map<string, CommandSource>} sources @param {string} input @param {CommandContext} ctx
 * @returns {{ items: Ranked[], later: Promise<Ranked[]> | null }}
 */
function runQuery(sources, input, ctx) {
  const { source: scoped, query: q } = route(sources, input);
  const pool = (scoped ? [scoped] : [...sources.values()]).sort(
    (a, b) => (b.priority ?? 0) - (a.priority ?? 0),
  );
  /** @type {Ranked[]} */
  const now = [];
  /** @type {Promise<Ranked[]>[]} */
  const waiting = [];
  for (const s of pool) {
    const out = s.items(q, ctx);
    if (Array.isArray(out)) now.push(...take(s, out, q, ctx));
    else waiting.push(Promise.resolve(out).then((cmds) => take(s, cmds, q, ctx)));
  }
  const items = rank(now);
  if (!waiting.length) return { items, later: null };
  return { items, later: Promise.all(waiting).then((lists) => rank([...now, ...lists.flat()])) };
}

export function createCommandRegistry() {
  /** @type {Map<string, CommandSource>} */
  const sources = new Map();
  return {
    /** @param {CommandSource} source @returns {() => void} */
    register(source) {
      checkSource(sources, source);
      sources.set(source.id, source);
      return () => void sources.delete(source.id);
    },
    query: (/** @type {string} */ input, /** @type {CommandContext} */ ctx) =>
      runQuery(sources, input, ctx),
    sources: () => [...sources.values()],
  };
}

/** @typedef {ReturnType<typeof createCommandRegistry>} CommandRegistry */
