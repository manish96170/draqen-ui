// Command queries (F26 9.9): permission filtering, fuzzy ranking and prefix modes over a registry's sources.
// Loaded with the command menu, not with the first-load bundle. Pure, no React.
import { fuzzyScore } from './fuzzy.js';
import { activeContext, contextSource } from '../command-context/context.js';

/** @typedef {import('./registry.js').Command} Command */
/** @typedef {import('./registry.js').CommandContext} CommandContext */
/** @typedef {import('./registry.js').CommandSource} CommandSource */
/** @typedef {import('./registry.js').Ranked} Ranked */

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

/** @param {CommandSource[]} sources @param {string} input @returns {{ source: CommandSource | null, query: string }} */
function route(sources, input) {
  const m = PREFIX.exec(input);
  const source = m && sources.find((s) => s.prefix === m[1]);
  return source ? { source, query: m[2] } : { source: null, query: input };
}

/** @param {Ranked[]} list */
const rank = (list) =>
  list
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));

/** Source priority breaks ties between matches; it never turns a non-match into a match.
 * @param {number} n @param {CommandSource} s */
const boost = (n, s) => (n > 0 ? n + (s.priority ?? 0) / 1e6 : n);

/** @param {CommandSource} s @param {Command[]} cmds @param {string} q @param {CommandContext} ctx @returns {Ranked[]} */
const take = (s, cmds, q, ctx) =>
  cmds
    .filter((c) => allowed(c, ctx))
    .map((c) => ({ ...c, sourceId: s.id, score: boost(score(c, q), s) }));

/**
 * Synchronous sources answer in `items`; slower ones arrive in `later`, which resolves with the full
 * ranked list (or is null when every source was synchronous).
 * @param {CommandSource[]} sources @param {string} input @param {CommandContext} ctx
 * @returns {{ items: Ranked[], later: Promise<Ranked[]> | null }}
 */
function runQuery(sources, input, ctx) {
  const { source: scoped, query: q } = route(sources, input);
  const pool = (scoped ? [scoped] : [...sources]).sort(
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

/** @param {import('./registry.js').CommandRegistry} registry @param {string} input @param {CommandContext} ctx */
export const queryCommands = (registry, input, ctx) => {
  const context = activeContext(registry);
  const sources = registry.sources();
  return runQuery(context ? [...sources, contextSource(context)] : sources, input, ctx);
};
