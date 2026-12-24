import { memo } from 'react';
import { useFormat } from '@/platform/i18n/react.js';
import { chainHandlers } from '../../primitives/chain.js';
import { cx } from '../../primitives/cx.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Chip } from '../Chip/index.jsx';
import { RowActions } from '../IssueRow/RowActions.jsx';
import css from './IssueCard.css?dq';

const MAX_LABELS = 2;

/**
 * Board card (min height `--dq-card-h`); store-free. `issue` is `{ id, key, title, dueDate?, labels? }`, `priority`
 * and `assignee` are slots. Enter or a click opens it. To make it draggable spread the reorder kit's
 * `itemProps(id)` (`@/platform/dnd`) as `reorder`: Space lifts, arrows move, Space or Enter drops, Esc cancels,
 * Alt+Arrow moves directly, all announced by the kit's live region; `pointerProps` carries the pointer drag
 * handlers of the owning board. `actions` (Menu entries such as "Move to…") are the single-pointer alternative to
 * dragging (WCAG 2.5.7). `selected` adds a check mark in the key row, not just a fill.
 * @typedef {{ issue: { id: string, key: string, title: string, dueDate?: string, labels?: { id: string, name: string, color: string }[] },
 *   priority?: import('react').ReactNode, assignee?: import('react').ReactNode, selected?: boolean, dragging?: boolean,
 *   onOpen?: (id: string) => void, reorder?: Record<string, unknown>, pointerProps?: Record<string, unknown>,
 *   actions?: import('../Menu/MenuItems.jsx').MenuEntry[] }} IssueCardProps
 * @param {IssueCardProps} props
 */
export const IssueCard = memo(function IssueCard(/** @type {IssueCardProps} */ props) {
  useKitStyles('issuecard', css);
  const {
    issue,
    priority,
    assignee,
    selected,
    dragging,
    onOpen,
    reorder = {},
    pointerProps = {},
    actions,
  } = props;
  const fmt = useFormat();
  const open = (/** @type {import('react').KeyboardEvent} */ e) => {
    // biome-ignore lint/plugin: Enter on the focused card (not a text field) opens it
    if (e.key === 'Enter' && e.target === e.currentTarget && !e.defaultPrevented)
      onOpen?.(issue.id);
  };
  const handlers = chainHandlers({ ...reorder, ...pointerProps }, { onKeyDown: open });
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Enter is handled in onKeyDown (merged with the reorder keys)
    <article
      aria-label={`${issue.key} ${issue.title}`}
      className={cx('dq-icard', selected && 'is-selected')}
      data-selected={selected ? '' : undefined}
      data-dragging={dragging ? '' : undefined}
      data-issue-id={issue.id}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the card is the keyboard unit (open, reorder)
      tabIndex={0}
      onClick={(e) =>
        e.target === e.currentTarget || !(/** @type {Element} */ (e.target).closest('button'))
          ? onOpen?.(issue.id)
          : undefined
      }
      {...handlers}
    >
      <div className="dq-icard__top">
        <span className="dq-icard__key">{issue.key}</span>
        {selected && (
          <span className="dq-icard__tick" aria-hidden="true">
            ✓
          </span>
        )}
        <span className="dq-icard__grow" />
        {assignee}
        <RowActions items={actions} issueKey={issue.key} />
      </div>
      <p className="dq-icard__title">{issue.title}</p>
      <div className="dq-icard__foot">
        {priority}
        {(issue.labels ?? []).slice(0, MAX_LABELS).map((l) => (
          <Chip key={l.id} label={l.name} color={l.color} />
        ))}
        {issue.dueDate && (
          <span className="dq-icard__due">
            {fmt.dateOnly(issue.dueDate, { month: 'short', day: 'numeric' })}
          </span>
        )}
      </div>
    </article>
  );
});
