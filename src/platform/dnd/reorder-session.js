import { clampIndex } from './moveItem.js';
import { reorderIntent } from './reorder-intent.js';

/** @typedef {'picked_up' | 'moved' | 'dropped' | 'cancelled' | 'limit'} Kind */

/**
 * Mutable state of one reorder list, kept in a ref by the hook.
 * @typedef {Object} Session
 * @property {readonly string[]} ids current order
 * @property {(id: string) => string} nameOf
 * @property {(id: string, to: number, from: number) => void} onMove
 * @property {import('react').Dispatch<import('react').SetStateAction<string | null>>} setLifted
 * @property {(kind: Kind, args: { name: string, position: number, total: number }) => void} announce
 * @property {{ id: string, root: Node } | null} focusBack item to focus after the next render
 * @property {number} origin index at lift time
 */

/** @param {Session} s @param {Kind} kind @param {string} id @param {number} index */
const say = (s, kind, id, index) =>
  s.announce(kind, { name: s.nameOf(id), position: index + 1, total: s.ids.length });

/** @param {Session} s @param {string} id @param {number} to @param {Node} root */
function moveTo(s, id, to, root) {
  const from = s.ids.indexOf(id);
  const next = clampIndex(to, s.ids.length);
  if (from < 0) return;
  if (next === from) return say(s, 'limit', id, from);
  s.focusBack = { id, root };
  s.onMove(id, next, from);
  say(s, 'moved', id, next);
}

/** @param {Session} s @param {string} id @param {boolean} drop @param {Node} root */
function finish(s, id, drop, root) {
  const from = s.ids.indexOf(id);
  s.setLifted(null);
  if (drop) return say(s, 'dropped', id, from);
  if (s.origin !== from) {
    s.focusBack = { id, root };
    s.onMove(id, s.origin, from);
  }
  say(s, 'cancelled', id, s.origin);
}

/**
 * @param {import('./reorder-intent.js').Intent} intent
 * @param {string} id
 * @param {Node} root the root node (document or shadow root) the item lives in
 * @param {Session} s
 */
export function applyIntent(intent, id, root, s) {
  const from = s.ids.indexOf(id);
  if (intent.type === 'lift') {
    s.origin = from;
    s.setLifted(id);
    say(s, 'picked_up', id, from);
  } else if (intent.type === 'step') moveTo(s, id, from + intent.delta, root);
  else if (intent.type === 'edge')
    moveTo(s, id, intent.end === 'start' ? 0 : s.ids.length - 1, root);
  else finish(s, id, intent.type === 'drop', root);
}

/** @param {Session} s */
export function restoreFocus(s) {
  const back = s.focusBack;
  s.focusBack = null;
  if (!back) return;
  const scope = /** @type {ParentNode & { activeElement?: Element | null }} */ (back.root);
  const el = [...scope.querySelectorAll('[data-reorder-id]')].find(
    (n) => /** @type {HTMLElement} */ (n).dataset.reorderId === back.id,
  );
  if (el && scope.activeElement !== el) /** @type {HTMLElement} */ (el).focus();
}

/**
 * A reorder re-render may blur and refocus the item; only a real focus loss ends the lift.
 * @param {HTMLElement} item @param {Session} s
 */
export function endLiftOnBlur(item, s) {
  setTimeout(() => {
    const root = /** @type {Document | ShadowRoot} */ (item.getRootNode());
    if (s.focusBack || root.activeElement === item) return;
    s.setLifted((id) => (id === item.dataset.reorderId ? null : id));
  }, 0);
}

/**
 * Keydown on an item: runs the intent for the pressed key, if any, and swallows the key.
 * @param {import('react').KeyboardEvent<HTMLElement>} e
 * @param {{ lifted: boolean, layout: import('./reorder-intent.js').Layout, s: Session }} ctx
 */
export function handleItemKey(e, { lifted, layout, s }) {
  const intent = reorderIntent(e.nativeEvent, lifted, layout);
  if (!intent || e.target !== e.currentTarget) return;
  e.preventDefault();
  e.stopPropagation();
  applyIntent(intent, e.currentTarget.dataset.reorderId ?? '', e.currentTarget.getRootNode(), s);
}
