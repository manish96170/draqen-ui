import { useFormat } from '@/platform/i18n/react.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Icon } from '../Icon/index.jsx';
import css from './IssueRow.css?dq';

/**
 * Group header with the issue row's height: a disclosure button (`aria-expanded`) holding the icon, title and
 * count. `title` is translated by the caller; `level` is the heading level of the group in the page (default 3).
 * @param {{ icon?: import('react').ReactNode, title: string, count: number, collapsed?: boolean, onToggle: () => void,
 *   level?: number }} p
 */
export function GroupHeaderRow({ icon, title, count, collapsed, onToggle, level = 3 }) {
  useKitStyles('issuerow', css);
  const fmt = useFormat();
  const Heading = /** @type {'h3'} */ (`h${Math.min(6, Math.max(1, level))}`);
  return (
    <Heading className="dq-irow dq-irow--group">
      <button type="button" className="dq-irow__gbtn" aria-expanded={!collapsed} onClick={onToggle}>
        <Icon name="chevronDown" size={14} className="dq-irow__chev" />
        {icon}
        <b>{title}</b>
        <span className="dq-irow__gcount">{fmt.number(count)}</span>
      </button>
    </Heading>
  );
}
