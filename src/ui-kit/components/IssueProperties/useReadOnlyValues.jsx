import { useFormat, useT } from '@/platform/i18n/react.js';
import { Avatar } from '../Avatar/index.jsx';
import { PriorityIcon } from '../PriorityIcon/index.jsx';
import { StatusIcon } from '../StatusIcon/index.jsx';

const PRIORITY_KEY = [
  'common.glyph.priority_none.label',
  'common.glyph.priority_urgent.label',
  'common.glyph.priority_high.label',
  'common.glyph.priority_medium.label',
  'common.glyph.priority_low.label',
];

/**
 * Plain-text values of every row, for a read-only panel (same glyphs as the pickers, no buttons).
 * Returns `{ status, priority, assignee, labels, project, cycle, due }` nodes.
 * @param {{ issue: Record<string, any>, statuses: any[], members: any[], labels: any[], projects: any[],
 *   cycles: any[], none: string }} p
 */
export function useReadOnlyValues({ issue, statuses, members, labels, projects, cycles, none }) {
  const t = useT();
  const fmt = useFormat();
  const status = statuses.find((s) => s.id === issue.statusId);
  const who = members.find((m) => m.id === issue.assigneeId);
  const level = issue.priority ?? 0;
  // i18n-key: common.glyph.priority_none.label
  const priorityName = t(PRIORITY_KEY[level] ?? PRIORITY_KEY[0]);
  const names = labels.filter((l) => (issue.labelIds ?? []).includes(l.id)).map((l) => l.name);
  return {
    status: status ? (
      <>
        <StatusIcon category={status.category} color={status.color} decorative /> {status.name}
      </>
    ) : (
      none
    ),
    priority: (
      <>
        <PriorityIcon level={level} decorative /> {priorityName}
      </>
    ),
    assignee: who ? (
      <>
        <Avatar id={who.id} name={who.name} src={who.src} size={16} decorative /> {who.name}
      </>
    ) : (
      t('common.state.unassigned.label')
    ),
    labels: names.length ? names.join(', ') : none,
    project: projects.find((p) => p.id === issue.projectId)?.name ?? none,
    cycle: cycles.find((c) => c.id === issue.cycleId)?.name ?? none,
    due: issue.dueDate ? fmt.dateOnly(issue.dueDate) : none,
    estimate: issue.estimate == null ? none : fmt.number(issue.estimate),
  };
}
