// The binding table behind the keymap: actions, overrides, handlers, the scope stack and the lookups the
// key handler needs. Plain functions over one table object, so keymap.js stays small. Pure, no React.
import { chordLabels, startsWithBareKey } from './chord.js';
import { resolveKeys, sequencesOf } from './conflicts.js';

/** @typedef {import('./chord.js').Platform} Platform */
/** @typedef {import('./conflicts.js').KeyAction} KeyAction */
/** @typedef {{ id: string, scope: string, seq: string[], action: KeyAction }} Entry */
/** @typedef {{ platform: Platform, actions: Map<string, KeyAction>, overrides: Record<string, string[] | null>,
 *   handlers: Map<string, { fn: (e: KeyboardEvent) => unknown }[]>, scopes: { scope: string }[],
 *   disableSingleKey: boolean, index: Entry[] | null }} Table */

const FIXED = ['dialog', 'editor'];

/** @param {Platform} platform @param {boolean} disableSingleKey @returns {Table} */
export const createTable = (platform, disableSingleKey) => ({
  platform,
  actions: new Map(),
  overrides: {},
  handlers: new Map(),
  scopes: [],
  disableSingleKey,
  index: null,
});

/** @param {Table} t @returns {Entry[]} one entry per binding of every action */
export function entries(t) {
  t.index ??= [...t.actions.values()].flatMap((action) =>
    sequencesOf(action, t.platform, t.overrides).map((seq) => ({
      id: action.id,
      scope: action.scope ?? 'global',
      seq,
      action,
    })),
  );
  return t.index;
}

/** Scope ids, highest priority first: dialog, editor, other scopes (newest first), then global. @param {Table} t */
export function scopeOrder(t) {
  const active = t.scopes.map((s) => s.scope);
  const others = [...new Set([...active].reverse())].filter(
    (s) => !FIXED.includes(s) && s !== 'global',
  );
  return [...FIXED.filter((s) => active.includes(s)), ...others, 'global'];
}

/** Entries that may fire now: active scope, a handler bound, allowed in the focused element.
 * @param {Table} t @param {boolean} editable @returns {Entry[]} best scope first */
export function candidates(t, editable) {
  const order = scopeOrder(t);
  const dialog = order.includes('dialog');
  return entries(t)
    .filter((e) => {
      if (!order.includes(e.scope) || !t.handlers.get(e.id)?.length) return false;
      if (dialog && e.scope !== 'dialog' && !e.action.overDialog) return false;
      if (editable && !e.action.allowInEditor) return false;
      return !((editable || t.disableSingleKey) && startsWithBareKey(e.seq));
    })
    .sort((x, y) => order.indexOf(x.scope) - order.indexOf(y.scope));
}

/** @param {Entry[]} list @param {string[]} steps */
export const exact = (list, steps) =>
  list.filter((e) => e.seq.length === steps.length && e.seq.every((s, i) => s === steps[i]));

/** @param {Entry[]} list @param {string[]} steps */
export const continues = (list, steps) =>
  list.some((e) => e.seq.length > steps.length && steps.every((s, i) => e.seq[i] === s));

/** @param {Table} t @param {string} id @returns {string[]} effective chords on this platform */
export function keysOf(t, id) {
  const a = t.actions.get(id);
  if (!a) return [];
  return Object.hasOwn(t.overrides, id) ? (t.overrides[id] ?? []) : resolveKeys(a.keys, t.platform);
}

/** @param {Table} t @param {string} id @returns {string[]} labels of the first binding, one per step */
export function labelsOf(t, id) {
  const [first] = keysOf(t, id);
  return first ? chordLabels(first, t.platform) : [];
}

/** @param {Table} t @param {string} id @param {(e: KeyboardEvent) => unknown} fn @returns {() => void} */
export function addHandler(t, id, fn) {
  const entry = { fn };
  t.handlers.set(id, [...(t.handlers.get(id) ?? []), entry]);
  return () => {
    const rest = (t.handlers.get(id) ?? []).filter((h) => h !== entry);
    if (rest.length) t.handlers.set(id, rest);
    else t.handlers.delete(id);
  };
}

/** @param {Table} t @param {string} scope @returns {() => void} */
export function enterScope(t, scope) {
  const entry = { scope };
  t.scopes.push(entry);
  return () => void t.scopes.splice(t.scopes.indexOf(entry), 1);
}
