import { useT } from '@/platform/i18n/react.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { PropertyRow } from '../PropertyRow/index.jsx';
import css from './IssueProperties.css?dq';
import { propertyRows } from './rows.jsx';
import { useReadOnlyValues } from './useReadOnlyValues.jsx';

/**
 * Details sidebar rows for one issue. Store-free: `issue` (`{ statusId, priority, assigneeId, labelIds, projectId,
 * cycleId, dueDate, estimate }`) and the option lists come in, `onChange(patch)` goes out with only the changed
 * field (for example `{ statusId }`; an emptied reference is `null`). `terms` renames row labels with already
 * translated strings (`status`, `priority`, `assignee`, `labels`, `project`, `cycle`, `due`, `estimate`).
 * `readOnly` shows the values as text with the same glyphs. Project and cycle rows are left out when there are no
 * options. The pickers are the kit's own, so each opens as a non-modal popover and returns focus to its trigger.
 * @typedef {{ issue: Record<string, any>, statuses: { id: string, name: string, category: string, color?: string }[],
 *   members: { id: string, name: string, src?: string }[], labels: { id: string, name: string, color: string }[],
 *   projects?: { id: string, name: string }[], cycles?: { id: string, name: string }[],
 *   onChange: (patch: Record<string, unknown>) => void, terms?: Record<string, string>, readOnly?: boolean }} IssuePropertiesProps
 * @param {IssuePropertiesProps} props
 */
export function IssueProperties(props) {
  useKitStyles('issue-properties', css);
  const { terms = {}, readOnly, projects = [], cycles = [] } = props;
  const t = useT();
  const none = t('common.issue.none.label');
  const shown = /** @type {Record<string, import('react').ReactNode>} */ (
    useReadOnlyValues({ ...props, projects, cycles, none })
  );
  const rows = propertyRows({ ...props, projects, cycles, t, none });
  return (
    // biome-ignore lint/a11y/useSemanticElements: a named group of PropertyRows; a fieldset is for form controls
    <div className="dq-props" role="group" aria-label={t('a11y.issue.properties.aria')}>
      {rows.map((r) => (
        <PropertyRow key={r.id} label={terms[r.id] ?? r.label} readOnly={readOnly || r.fixed}>
          {readOnly || r.fixed
            ? (shown[r.id] ?? /** @type {import('react').ReactNode} */ (r.value))
            : r.control}
        </PropertyRow>
      ))}
    </div>
  );
}
