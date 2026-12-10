/** @param {number} index @param {number} length @returns {number} index limited to 0..length-1 */
export const clampIndex = (index, length) => Math.max(0, Math.min(index, length - 1));

/**
 * Pure reorder: a new array with the item at `from` moved to `to` (clamped). Returns the same array when
 * nothing changes, so a state setter can bail out.
 * @template T
 * @param {readonly T[]} list
 * @param {number} from
 * @param {number} to
 * @returns {readonly T[]}
 */
export function moveItem(list, from, to) {
  if (from < 0 || from >= list.length) return list;
  const target = clampIndex(to, list.length);
  if (target === from) return list;
  const next = list.slice();
  next.splice(target, 0, ...next.splice(from, 1));
  return next;
}

/**
 * DOM move for consumers that reorder nodes themselves. `moveBefore()` keeps focus, iframes and animations
 * alive; without it, `before()` / `append()` are used. `ref` null means "move to the end".
 * @param {Element} parent
 * @param {Element} node
 * @param {Element | null} ref
 */
export function moveNode(parent, node, ref) {
  const p = /** @type {{ moveBefore?: (n: Node, r: Node | null) => void }} */ (parent);
  if (typeof p.moveBefore === 'function') {
    try {
      p.moveBefore(node, ref);
      return;
    } catch {
      // Not movable in place (for example another parent): fall through to a plain insert.
    }
  }
  if (ref) ref.before(node);
  else parent.append(node);
}
