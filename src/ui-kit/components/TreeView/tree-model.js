/** @typedef {{ id: string, title: string, parentId?: string | null, icon?: string }} TreeNode */

/** Children of `parent` (null = roots), in array order. @param {TreeNode[]} nodes @param {string | null} parent */
export const childrenOf = (nodes, parent) => nodes.filter((n) => (n.parentId ?? null) === parent);

/** True when `id` is `ancestor` or sits under it. @param {TreeNode[]} nodes @param {string} id @param {string} ancestor */
export function isWithin(nodes, id, ancestor) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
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
  const parent = nodes.find((x) => x.id === n.parentId);
  if (!parent) return undefined;
  return nodes.find((x) => x.id === parent.parentId) ?? null;
}
