import { Button } from '../Button/index.jsx';
import { DatePicker } from '../DatePicker/index.jsx';
import {
  AssigneePicker,
  LabelPicker,
  PriorityPicker,
  StatusPicker,
} from '../IssueFields/index.jsx';
import { Picker } from '../Picker/index.jsx';

/**
 * Project or cycle picker with a "None" choice. `kind` is `project` or `cycle`.
 * @param {{ kind: 'project' | 'cycle', opts: { id: string, name: string }[], value?: string | null, label: string,
 *   t: (k: string, p?: Record<string, unknown>) => string, none: string, onChange: (id: string | null) => void }} p
 */
function RefPicker({ kind, opts, value, label, t, none, onChange }) {
  const cur = opts.find((o) => o.id === value)?.name ?? none;
  const named = { name: cur };
  const trigger =
    kind === 'project'
      ? t('a11y.issue.project.trigger.aria', named)
      : t('a11y.issue.cycle.trigger.aria', named);
  const placeholder =
    kind === 'project'
      ? t('common.issue.project.placeholder')
      : t('common.issue.cycle.placeholder');
  return (
    <Picker
      label={label}
      placeholder={placeholder}
      options={[{ id: '', label: none }, ...opts.map((o) => ({ id: o.id, label: o.name }))]}
      value={value ?? ''}
      onChange={(v) => onChange(v || null)}
      trigger={
        <Button variant="ghost" aria-label={trigger}>
          {cur}
        </Button>
      }
    />
  );
}

/** @param {any} p @param {'project' | 'cycle'} kind @param {string} key */
function refRow(p, kind, key) {
  const { issue, onChange, terms = {}, t, none } = p;
  return {
    id: kind,
    label: kind === 'project' ? t('common.issue.project.label') : t('common.issue.cycle.label'),
    control: (
      <RefPicker
        kind={kind}
        opts={kind === 'project' ? p.projects : p.cycles}
        value={issue[key]}
        label={
          terms[kind] ??
          (kind === 'project' ? t('common.issue.project.label') : t('common.issue.cycle.label'))
        }
        t={t}
        none={none}
        onChange={(v) => onChange({ [key]: v })}
      />
    ),
  };
}

/** @param {any} p */
function coreRows({ issue, statuses, members, labels, onChange, t }) {
  return [
    {
      id: 'status',
      label: t('common.issue.status.label'),
      control: (
        <StatusPicker
          statuses={statuses}
          value={issue.statusId}
          onChange={(v) => onChange({ statusId: v })}
        />
      ),
    },
    {
      id: 'priority',
      label: t('common.issue.priority.label'),
      control: (
        <PriorityPicker value={issue.priority} onChange={(v) => onChange({ priority: v })} />
      ),
    },
    {
      id: 'assignee',
      label: t('common.issue.assignee.label'),
      control: (
        <AssigneePicker
          members={members}
          value={issue.assigneeId}
          onChange={(v) => onChange({ assigneeId: v })}
        />
      ),
    },
    {
      id: 'labels',
      label: t('common.issue.labels.label'),
      control: (
        <LabelPicker
          labels={labels}
          value={issue.labelIds}
          onChange={(v) => onChange({ labelIds: v })}
        />
      ),
    },
  ];
}

/**
 * @typedef {{ id: string, label: string, control?: import('react').ReactNode, fixed?: boolean, value?: unknown }} PropRow
 * The rows of the panel as data: `{ id, label (translated), control, fixed?, value? }`. `fixed` rows are never
 * editable (estimate).
 * @param {import('./index.jsx').IssuePropertiesProps & { t: (k: string, p?: Record<string, unknown>) => string, none: string,
 *   projects: { id: string, name: string }[], cycles: { id: string, name: string }[] }} p
 * @returns {PropRow[]}
 */
export function propertyRows(p) {
  const { issue, projects, cycles, onChange, terms = {}, t, none } = p;
  return [
    ...coreRows(p),
    ...(projects.length ? [refRow(p, 'project', 'projectId')] : []),
    ...(cycles.length ? [refRow(p, 'cycle', 'cycleId')] : []),
    {
      id: 'due',
      label: t('common.issue.due.label'),
      control: (
        <DatePicker
          label={terms.due ?? t('common.issue.due.label')}
          value={issue.dueDate}
          onChange={(v) => onChange({ dueDate: v })}
        />
      ),
    },
    {
      id: 'estimate',
      label: t('common.issue.estimate.label'),
      fixed: true,
      value: issue.estimate ?? none,
    },
  ];
}
