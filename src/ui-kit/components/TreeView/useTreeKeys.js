import { childrenOf, indentTarget, outdentTarget } from './tree-model.js';

/**
 * @typedef {{ rows: { node: any }[], nodes: any[], open: Set<string>, readOnly?: boolean, rtl: boolean,
 *   focusId: (id: string) => void, toggle: (id: string, v: boolean) => void,
 *   move: (node: any, parent: any | null) => void, select: (id: string) => void }} TreeKeyCtx
 */

/** Alt+forward indents under the previous sibling, Alt+back outdents. @param {any} n @param {boolean} indent @param {TreeKeyCtx} ctx */
function reparent(n, indent, ctx) {
  if (ctx.readOnly) return;
  const target = indent ? indentTarget(ctx.nodes, n) : outdentTarget(ctx.nodes, n);
  if (target === undefined) return;
  if (target) ctx.toggle(target.id, true);
  ctx.move(n, target);
}

/** @param {TreeKeyCtx} ctx @param {number} i */
const focusAt = (ctx, i) =>
  ctx.focusId(ctx.rows[Math.max(0, Math.min(ctx.rows.length - 1, i))].node.id);

/** @param {string} id @param {number} at @param {boolean} forward @param {TreeKeyCtx} ctx */
function horizontal(id, at, forward, ctx) {
  const go = (/** @type {number} */ i) => focusAt(ctx, i);
  const n = ctx.rows[at].node;
  const kids = childrenOf(ctx.nodes, id).length > 0;
  if (forward) {
    if (!kids) return;
    if (ctx.open.has(id)) go(at + 1);
    else ctx.toggle(id, true);
  } else if (kids && ctx.open.has(id)) ctx.toggle(id, false);
  else if (n.parentId) ctx.focusId(n.parentId);
}

/**
 * Keyboard for a focused treeitem: Up/Down/Home/End move, Right expands or enters, Left collapses or goes to the
 * parent (both follow the writing direction), Enter/Space select, Alt+Right/Left indent/outdent.
 * @param {import('react').KeyboardEvent<HTMLElement>} e @param {TreeKeyCtx} ctx
 */
export function treeKey(e, ctx) {
  const id = /** @type {HTMLElement} */ (e.target).dataset.node;
  const at = ctx.rows.findIndex((r) => r.node.id === id);
  if (!id || at < 0 || e.ctrlKey || e.metaKey) return;
  const go = (/** @type {number} */ i) => focusAt(ctx, i);
  const forwardKey = ctx.rtl ? 'ArrowLeft' : 'ArrowRight';
  const backKey = ctx.rtl ? 'ArrowRight' : 'ArrowLeft';
  const k = e.key;
  if (e.altKey && (k === forwardKey || k === backKey))
    reparent(ctx.rows[at].node, k === forwardKey, ctx);
  else if (e.altKey || e.shiftKey) return;
  else if (k === 'ArrowDown') go(at + 1);
  else if (k === 'ArrowUp') go(at - 1);
  else if (k === 'Home') go(0);
  else if (k === 'End') go(ctx.rows.length - 1);
  else if (k === forwardKey || k === backKey) horizontal(id, at, k === forwardKey, ctx);
  else if (k === 'Enter' || k === ' ') ctx.select(id);
  else return;
  e.preventDefault();
}
