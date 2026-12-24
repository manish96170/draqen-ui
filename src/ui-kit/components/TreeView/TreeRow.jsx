import { useT } from '@/platform/i18n/react.js';
import { TreeMoves } from './TreeMoves.jsx';
import { Icon } from '../Icon/index.jsx';

/**
 * One treeitem. Focus is real DOM focus on the row (roving tabindex). The twist button is a pointer
 * convenience (`tabIndex` -1): keyboard users expand with Right and collapse with Left.
 * @param {{ row: { node: any, level: number, index: number, size: number }, open: boolean, hasKids: boolean,
 *   active: boolean, selected: boolean, over: boolean, dragging: boolean, draggable: boolean,
 *   onToggle: () => void, onSelect: () => void, dragProps: Record<string, unknown>, moves?: import('react').ComponentProps<typeof TreeMoves> | null }} p
 */
export function TreeRow({
  row,
  open,
  hasKids,
  active,
  selected,
  over,
  dragging,
  draggable,
  onToggle,
  onSelect,
  dragProps,
  moves,
}) {
  const t = useT();
  const { node, level, index, size } = row;
  return (
    // biome-ignore lint/a11y/useFocusableInteractive: tabIndex is set below
    // biome-ignore lint/a11y/useKeyWithClickEvents: keys are handled on the tree
    <div
      role="treeitem"
      tabIndex={active ? 0 : -1}
      aria-level={level}
      aria-posinset={index + 1}
      aria-setsize={size}
      aria-selected={selected}
      aria-expanded={hasKids ? open : undefined}
      data-node={node.id}
      data-selected={selected ? '' : undefined}
      data-over={over ? '' : undefined}
      data-dragging={dragging ? '' : undefined}
      data-draggable={draggable ? '' : undefined}
      className="dq-tree__item"
      style={/** @type {any} */ ({ '--dq-tree-level': level })}
      onClick={onSelect}
      {...dragProps}
    >
      {hasKids ? (
        <button
          type="button"
          tabIndex={-1}
          className="dq-tree__twist"
          aria-label={
            open
              ? t('common.tree.collapse.label', { name: node.title })
              : t('common.tree.expand.label', { name: node.title })
          }
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
        >
          <Icon name={open ? 'chevronDown' : 'chevronRight'} size={12} />
        </button>
      ) : (
        <span className="dq-tree__twist" aria-hidden="true" />
      )}
      <Icon name={node.icon ?? (hasKids ? 'folder' : 'book')} size={14} />
      <span className="dq-tree__label">{node.title}</span>
      {moves && <TreeMoves {...moves} />}
    </div>
  );
}
