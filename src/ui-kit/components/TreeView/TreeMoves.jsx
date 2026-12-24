import { useT } from '@/platform/i18n/react.js';
import { Icon } from '../Icon/index.jsx';

/**
 * Indent and Outdent buttons of a row: the single-pointer alternative to dragging (WCAG 2.5.7). They call the
 * same move as Alt+Right and Alt+Left, so the move is announced and the row keeps focus. Out of the tab order
 * (`tabIndex` -1) because keyboard users have the Alt keys.
 * @param {{ name: string, canIndent: boolean, canOutdent: boolean, onIndent: () => void, onOutdent: () => void }} p
 */
export function TreeMoves({ name, canIndent, canOutdent, onIndent, onOutdent }) {
  const t = useT();
  const btn = (
    /** @type {string} */ icon,
    /** @type {string} */ label,
    /** @type {boolean} */ on,
    /** @type {() => void} */ run,
  ) => (
    <button
      type="button"
      tabIndex={-1}
      className="dq-tree__move"
      aria-label={label}
      disabled={!on}
      onClick={(e) => {
        e.stopPropagation();
        run();
      }}
    >
      <Icon name={icon} size={12} />
    </button>
  );
  return (
    <span className="dq-tree__moves">
      {btn('chevronLeft', t('common.tree.outdent.label', { name }), canOutdent, onOutdent)}
      {btn('chevronRight', t('common.tree.indent.label', { name }), canIndent, onIndent)}
    </span>
  );
}
