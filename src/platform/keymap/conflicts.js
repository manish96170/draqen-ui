// Binding resolution and conflict detection (F26 9.5). Pure, no React.
import { parseChord } from './chord.js';

/** @typedef {import('./chord.js').Platform} Platform */
/** @typedef {string[] | { default?: string[], mac?: string[], win?: string[], linux?: string[] }} Keys
 * Per-platform arrays exist for keys a browser or OS reserves on one platform only. */
/** @typedef {{ id: string, keys: Keys, scope?: string, allowInEditor?: boolean, overDialog?: boolean,
 *   labelKey?: string, group?: string, featureId?: string }} KeyAction */
/** @typedef {{ a: string, b: string, kind: 'same' | 'prefix', sequence: string, scope: string }} Conflict */

/** @param {Keys | undefined} keys @param {Platform} platform @returns {string[]} */
export function resolveKeys(keys, platform) {
  if (Array.isArray(keys)) return keys;
  return keys?.[platform] ?? keys?.default ?? [];
}

/**
 * @param {KeyAction} action @param {Platform} platform
 * @param {Record<string, string[] | null>} [overrides] `null` or `[]` means unbound
 * @returns {string[][]} canonical step lists, one per binding
 */
export function sequencesOf(action, platform, overrides = {}) {
  const own = Object.hasOwn(overrides, action.id) ? overrides[action.id] : undefined;
  const keys = own === undefined ? resolveKeys(action.keys, platform) : (own ?? []);
  return keys.map((k) => parseChord(k, platform));
}

/** Scopes overlap when equal or when either is `global` (the same rule the feature registry checks). */
/** @param {string} a @param {string} b */
const overlap = (a, b) => a === b || a === 'global' || b === 'global';
/** @param {string[]} a @param {string[]} b */
const isPrefix = (a, b) => a.length <= b.length && a.every((t, i) => t === b[i]);

/** @param {{ id: string, scope: string, seqs: string[][] }} x @param {{ id: string, scope: string, seqs: string[][] }} y @returns {Conflict[]} */
function pairConflicts(x, y) {
  if (x.id === y.id || !overlap(x.scope, y.scope)) return [];
  /** @type {Conflict[]} */
  const out = [];
  for (const s of x.seqs) {
    for (const t of y.seqs) {
      if (!isPrefix(s, t) && !isPrefix(t, s)) continue;
      out.push({
        a: x.id,
        b: y.id,
        kind: s.length === t.length ? 'same' : 'prefix',
        sequence: s.length <= t.length ? s.join(' ') : t.join(' '),
        scope: x.scope === y.scope ? x.scope : 'global',
      });
    }
  }
  return out;
}

/**
 * Same sequence, or one sequence a prefix of the other, in overlapping scopes.
 * @param {readonly KeyAction[]} actions @param {{ platform: Platform,
 *   overrides?: Record<string, string[] | null>, only?: string }} opts `only` keeps conflicts that involve that action id
 * @returns {Conflict[]} deterministic order
 */
export function findConflicts(actions, { platform, overrides, only }) {
  const rows = actions.map((a) => ({
    id: a.id,
    scope: a.scope ?? 'global',
    seqs: sequencesOf(a, platform, overrides),
  }));
  return rows.flatMap((x, i) =>
    rows
      .slice(i + 1)
      .filter((y) => !only || x.id === only || y.id === only)
      .flatMap((y) => pairConflicts(x, y)),
  );
}

/**
 * Applies a rebind to a copy of the overrides. With `swap`, the clashing actions lose their keys.
 * @param {readonly KeyAction[]} actions
 * @param {{ platform: Platform, overrides: Record<string, string[] | null>, id: string,
 *   keys: string[] | null, swap: boolean }} o
 * @returns {{ ok: true, overrides: Record<string, string[] | null> } | { ok: false, conflicts: Conflict[] }}
 */
export function planRebind(actions, { platform, overrides, id, keys, swap }) {
  const next = { ...overrides, [id]: keys };
  const conflicts = findConflicts(actions, { platform, overrides: next, only: id });
  if (conflicts.length && !swap) return { ok: false, conflicts };
  for (const c of conflicts) next[c.a === id ? c.b : c.a] = null;
  return { ok: true, overrides: next };
}
