/** @typedef {{ id: string, title: string, parentId?: string | null, icon?: string }} TreeNode */

const cache = new WeakMap();

/** Parent and id indexes of a node list, built once per array identity. @param {TreeNode[]} nodes @returns {{ byId: Map<string, TreeNode>, kids: Map<string | null, TreeNode[]> }} */
export function indexOf(nodes) {
  let hit = cache.get(nodes);
  if (!hit) {
    hit = { byId: new Map(), kids: new Map() };
    for (const n of nodes) {
      hit.byId.set(n.id, n);
      const p = n.parentId ?? null;
      const list = hit.kids.get(p);
      if (list) list.push(n);
      else hit.kids.set(p, [n]);
    }
    cache.set(nodes, hit);
  }
  return hit;
}

/** Children of `parent` (null = roots), in array order. @param {TreeNode[]} nodes @param {string | null} parent */
export const childrenOf = (nodes, parent) => indexOf(nodes).kids.get(parent) ?? [];

/** True when `id` is `ancestor` or sits under it. @param {TreeNode[]} nodes @param {string} id @param {string} ancestor */
export function isWithin(nodes, id, ancestor) {
  const { byId } = indexOf(nodes);
  for (let n = byId.get(id), guard = nodes.length; n && guard >= 0; guard -= 1) {
    if (n.id === ancestor) return true;
    n = n.parentId ? byId.get(n.parentId) : undefined;
  }
  return false;
}

/**
 * Visible rows in order: `{ node, level, index (position among siblings), size (sibling count) }`.
 * @param {TreeNode[]} nodes @param {ReadonlySet<string>} open
 */
export function flatten(nodes, open) {
  /** @type {{ node: TreeNode, level: number, index: number, size: number }[]} */
  const out = [];
  const walk = (/** @type {string | null} */ parent, /** @type {number} */ level) => {
    const sib = childrenOf(nodes, parent);
    sib.forEach((node, index) => {
      out.push({ node, level, index, size: sib.length });
      if (open.has(node.id)) walk(node.id, level + 1);
    });
  };
  walk(null, 1);
  return out;
}

/** New parent for an indent (last child of the previous sibling), or `undefined` if impossible. @param {TreeNode[]} nodes @param {TreeNode} n */
export function indentTarget(nodes, n) {
  const sib = childrenOf(nodes, n.parentId ?? null);
  return sib[sib.findIndex((x) => x.id === n.id) - 1];
}

/** New parent for an outdent: the grandparent node (null = root), `undefined` when already at the root. @param {TreeNode[]} nodes @param {TreeNode} n @returns {TreeNode | null | undefined} */
export function outdentTarget(nodes, n) {
  if (!n.parentId) return undefined;
  const { byId } = indexOf(nodes);
  const parent = byId.get(n.parentId);
  if (!parent) return undefined;
  return (parent.parentId && byId.get(parent.parentId)) || null;
}
