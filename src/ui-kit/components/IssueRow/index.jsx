import { memo } from 'react';
import { useFormat, useT } from '@/platform/i18n/react.js';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Checkbox } from '../Checkbox/index.jsx';
import { Chip } from '../Chip/index.jsx';
import css from './IssueRow.css?dq';
import { RowActions } from './RowActions.jsx';

export { GroupHeaderRow } from './GroupHeaderRow.jsx';

const MAX_LABELS = 2;

/**
 * Keys of a focused issue row: Space toggles selection, Enter opens. Exported so a VirtualList can run it from
 * `onRowKeyDown` (the list's row element, not this component, holds focus there). Ignores keys from controls inside.
 * @param {import('react').KeyboardEvent<HTMLElement>} e
 * @param {{ id: string, selected?: boolean, onSelect?: (id: string, on: boolean) => void, onOpen?: (id: string) => void }} h
 */
export function issueRowKeyDown(e, h) {
  const t = /** @type {HTMLElement} */ (e.target);
  const own =
    t === e.currentTarget || t.hasAttribute('data-row') || t.hasAttribute('data-issue-id');
  if (!own || e.nativeEvent.isComposing) return;
  // biome-ignore lint/plugin: Enter on the focused row (not a text field) opens the issue
  if (e.key === 'Enter') h.onOpen?.(h.id);
  else if (e.key === ' ') h.onSelect?.(h.id, !h.selected);
  else return;
  e.preventDefault();
}

/** Sub-issue progress, labels and due date of a row. @param {{ issue: IssueRowProps['issue'] }} p */
function RowMeta({ issue }) {
  const t = useT();
  const fmt = useFormat();
  return (
    <>
      {issue.subCount ? (
        <span
          className="dq-irow__sub"
          title={t('a11y.issue.sub.aria', { done: issue.subDone ?? 0, total: issue.subCount })}
        >
          {issue.subDone ?? 0}/{issue.subCount}
        </span>
      ) : null}
      <span className="dq-irow__labels">
        {(issue.labels ?? []).slice(0, MAX_LABELS).map((l) => (
          <Chip key={l.id} label={l.name} color={l.color} />
        ))}
      </span>
      <span className="dq-irow__due">
        {issue.dueDate ? fmt.dateOnly(issue.dueDate, { month: 'short', day: 'numeric' }) : ''}
      </span>
    </>
  );
}

/**
 * One fixed-height issue row (`--dq-row-h`, never under `--dq-hit-min`); store-free. `issue` is `{ id, key, title,
 * dueDate?, labels?, subDone?, subCount? }`; the pickers arrive as slots (`priority`, `status`, `assignee`, usually
 * the compact `bare` ones from IssueFields) and `updated` is already formatted. Put it in a `VirtualList` row
 * (`tabIndex={-1}`, keys through `issueRowKeyDown`) or alone (default tab stop). The checkbox selects, the title
 * opens, `actions` (Menu entries) is the keyboard and single-pointer route to row commands. Selection shows as a
 * checked box plus the selected fill; `active` is the focus-follow marker (a bar on the start edge).
 * @typedef {{ issue: { id: string, key: string, title: string, dueDate?: string, labels?: { id: string, name: string, color: string }[],
 *   subDone?: number, subCount?: number }, selected?: boolean, active?: boolean, tabIndex?: number,
 *   onSelect?: (id: string, on: boolean) => void, onOpen?: (id: string) => void, priority?: import('react').ReactNode,
 *   status?: import('react').ReactNode, assignee?: import('react').ReactNode, updated?: string,
 *   actions?: import('../Menu/MenuItems.jsx').MenuEntry[] }} IssueRowProps
 * @param {IssueRowProps} props
 */
export const IssueRow = memo(function IssueRow(/** @type {IssueRowProps} */ props) {
  useKitStyles('issuerow', css);
  const {
    issue,
    selected,
    active,
    tabIndex = 0,
    onSelect,
    onOpen,
    priority,
    status,
    assignee,
    updated,
    actions,
  } = props;
  const t = useT();
  const h = { id: issue.id, selected, onSelect, onOpen };
  return (
    <article
      aria-label={`${issue.key} ${issue.title}`}
      className={cx('dq-irow', selected && 'is-selected')}
      data-selected={selected ? '' : undefined}
      data-active={active ? '' : undefined}
      data-issue-id={issue.id}
      tabIndex={tabIndex}
      onKeyDown={(e) => issueRowKeyDown(e, h)}
    >
      <Checkbox
        checked={!!selected}
        aria-label={t('a11y.issue.row.select.aria', { key: issue.key })}
        onChange={(on) => onSelect?.(issue.id, on)}
      />
      <span className="dq-irow__cell">{priority}</span>
      <span className="dq-irow__key">{issue.key}</span>
      <span className="dq-irow__cell">{status}</span>
      <button
        type="button"
        tabIndex={-1}
        className="dq-irow__title"
        onClick={() => onOpen?.(issue.id)}
      >
        {issue.title}
      </button>
      <RowMeta issue={issue} />
      <span className="dq-irow__cell">{assignee}</span>
      <span className="dq-irow__upd">{updated}</span>
      <RowActions items={actions} issueKey={issue.key} />
    </article>
  );
});
