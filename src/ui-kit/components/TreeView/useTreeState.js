import { useMemo, useRef, useState } from 'react';
import { useReorderAnnouncer } from '@/platform/dnd/useReorderAnnouncer.js';
import {
  childrenOf,
  flatten,
  indentTarget,
  indexOf,
  isWithin,
  outdentTarget,
} from './tree-model.js';

/** Open node ids and a toggle. @param {import('./tree-model.js').TreeNode[]} nodes @param {string[]} collapsed */
function useOpen(nodes, collapsed) {
  const [open, setOpen] = useState(
    () =>
      new Set(
        nodes
          .filter((n) => n.parentId && !collapsed.includes(n.parentId))
          .map((n) => /** @type {string} */ (n.parentId)),
      ),
  );
  const toggle = (/** @type {string} */ id, /** @type {boolean} */ v) =>
    setOpen((s) => {
      const next = new Set(s);
      if (v) next.add(id);
      else next.delete(id);
      return next;
    });
  return { open, toggle };
}

/** Indent and outdent of one node, shared by keys and buttons. @param {{ nodes: any[], toggle: (id: string, v: boolean) => void, move: (n: any, p: any) => void }} o */
function useReparent({ nodes, toggle, move }) {
  return {
    indent: (/** @type {any} */ n) => {
      const target = indentTarget(nodes, n);
      if (!target) return;
      toggle(target.id, true);
      move(n, target);
    },
    outdent: (/** @type {any} */ n) => {
      const target = outdentTarget(nodes, n);
      if (target !== undefined) move(n, target);
    },
  };
}

/**
 * Expansion, roving focus and moves of a tree. Moves are announced through the reorder kit's announcer
 * ("Moved X to position n of m"); the moved node keeps focus after the parent re-renders.
 * @param {{ nodes: import('./tree-model.js').TreeNode[], collapsed: string[], readOnly?: boolean,
 *   onMove?: (id: string, parentId: string | null) => void }} o
 */
export function useTreeState({ nodes, collapsed, readOnly, onMove }) {
  const root = useRef(/** @type {HTMLDivElement | null} */ (null));
  const { open, toggle } = useOpen(nodes, collapsed);
  const [focusedId, setFocusedId] = useState(/** @type {string | null} */ (null));
  const { message, announce } = useReorderAnnouncer(0);
  const rows = useMemo(() => flatten(nodes, open), [nodes, open]);
  const focusRow = (/** @type {string} */ id) => {
    setFocusedId(id);
    /** @type {HTMLElement | null | undefined} */ (
      root.current?.querySelector(`[data-node="${CSS.escape(id)}"]`)
    )?.focus();
  };
  const move = (/** @type {any} */ n, /** @type {any} */ parent) => {
    if (readOnly || !onMove) return;
    const parentId = parent?.id ?? null;
    onMove(n.id, parentId);
    const total = childrenOf(nodes, parentId).filter((x) => x.id !== n.id).length + 1;
    announce('moved', { name: n.title, position: total, total });
    setFocusedId(n.id);
    requestAnimationFrame(() => focusRow(n.id));
  };
  const nest = (/** @type {string} */ id, /** @type {string} */ targetId) => {
    const n = indexOf(nodes).byId.get(id);
    const target = indexOf(nodes).byId.get(targetId);
    if (!n || !target || isWithin(nodes, targetId, id) || n.parentId === targetId) return;
    toggle(targetId, true);
    move(n, target);
  };
  const { indent, outdent } = useReparent({ nodes, toggle, move });
  return {
    indent,
    outdent,
    root,
    open: /** @type {Set<string>} */ (open),
    rows,
    message,
    focusedId,
    setFocusedId,
    toggle,
    focusRow,
    move,
    nest,
  };
}
