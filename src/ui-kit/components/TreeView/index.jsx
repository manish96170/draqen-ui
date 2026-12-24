import { ReorderLiveRegion } from '@/platform/dnd/index.js';
import { useT } from '@/platform/i18n/react.js';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import css from './TreeView.css?dq';
import { TreeRow } from './TreeRow.jsx';
import { childrenOf, indentTarget, indexOf, outdentTarget } from './tree-model.js';
import { treeKey } from './useTreeKeys.js';
import { useTreeDrag } from './useTreeDrag.js';
import { useTreeState } from './useTreeState.js';

/** Per-row state and handlers for TreeRow. @param {string} id @param {any} c */
function rowState(id, { st, drag, selectedId, readOnly, onSelect, nodes }) {
  const n = indexOf(nodes).byId.get(id);
  return {
    moves:
      readOnly || !n
        ? null
        : {
            name: n.title,
            canIndent: indentTarget(nodes, n) !== undefined,
            canOutdent: outdentTarget(nodes, n) !== undefined,
            onIndent: () => st.indent(n),
            onOutdent: () => st.outdent(n),
          },
    open: st.open.has(id),
    selected: id === selectedId,
    over: drag.drag?.over === id,
    dragging: drag.drag?.id === id,
    draggable: !readOnly,
    onToggle: () => st.toggle(id, !st.open.has(id)),
    onSelect: () => onSelect?.(id),
    dragProps: readOnly ? {} : drag.handlers(id),
  };
}

/**
 * Nested tree (`role="tree"`, one tab stop, real focus on the row). `nodes`: `{ id, title, parentId?, icon? }`
 * (titles already translated). Keys: Up/Down/Home/End, Right/Left expand, collapse or step to the parent (mirrored
 * in RTL), Enter/Space select, Alt+Right indents under the previous sibling and Alt+Left outdents. A pointer drag
 * onto a row nests under it. Every move calls `onMove(id, newParentId | null)` and is announced through the
 * reorder kit (`@/platform/dnd`). `collapsed` lists ids that start closed. `readOnly` disables moves.
 * @typedef {{ nodes: import('./tree-model.js').TreeNode[], selectedId?: string, onSelect?: (id: string) => void,
 *   onMove?: (id: string, parentId: string | null) => void, label: string, readOnly?: boolean,
 *   collapsed?: string[], empty?: import('react').ReactNode, className?: string }} TreeViewProps
 * @param {TreeViewProps} props
 */
export function TreeView(props) {
  useKitStyles('treeview', css);
  const { nodes, selectedId, onSelect, onMove, label, readOnly, empty, className } = props;
  const collapsed = props.collapsed ?? [];
  const t = useT();
  const st = useTreeState({ nodes, collapsed, readOnly, onMove });
  const { rows } = st;
  const drag = useTreeDrag(readOnly ? () => {} : st.nest);
  if (nodes.length === 0)
    return <p className="dq-tree__empty">{empty ?? t('common.list.empty.label')}</p>;
  const stop =
    rows.find((r) => r.node.id === (st.focusedId ?? selectedId))?.node.id ?? rows[0].node.id;
  const onKeyDown = (/** @type {import('react').KeyboardEvent<HTMLElement>} */ e) =>
    treeKey(e, {
      ...st,
      nodes,
      readOnly,
      rtl: getComputedStyle(e.currentTarget).direction === 'rtl',
      focusId: st.focusRow,
      select: (id) => onSelect?.(id),
    });
  return (
    <>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: row keys are handled on the tree */}
      <div
        ref={st.root}
        role="tree"
        aria-label={label}
        className={cx('dq-tree', className)}
        onKeyDown={onKeyDown}
        onFocus={(e) => st.setFocusedId(e.target.dataset.node ?? st.focusedId)}
      >
        {rows.map((row) => (
          <TreeRow
            key={row.node.id}
            row={row}
            hasKids={childrenOf(nodes, row.node.id).length > 0}
            active={row.node.id === stop}
            {...rowState(row.node.id, { st, drag, selectedId, readOnly, onSelect, nodes })}
          />
        ))}
      </div>
      <ReorderLiveRegion message={st.message} />
    </>
  );
}
