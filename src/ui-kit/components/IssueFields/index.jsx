import { useMemo } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { useKitStyles } from '../../primitives/use-kit-styles.js';
import { Avatar } from '../Avatar/index.jsx';
import { Picker } from '../Picker/index.jsx';
import { PriorityIcon } from '../PriorityIcon/index.jsx';
import { StatusIcon } from '../StatusIcon/index.jsx';
import { FieldTrigger } from './FieldTrigger.jsx';
import css from './IssueFields.css?dq';

/** Priority levels in picker order (urgent first, none last). */
export const PRIORITY_LEVELS = [1, 2, 3, 4, 0];
const PRIORITY_KEY = [
  'common.glyph.priority_none.label',
  'common.glyph.priority_urgent.label',
  'common.glyph.priority_high.label',
  'common.glyph.priority_medium.label',
  'common.glyph.priority_low.label',
];

/**
 * @typedef {{ open?: boolean, onOpenChange?: (o: boolean) => void, bare?: boolean }} PickerShell
 * Status picker. `statuses` are `{ id, name, category, color? }` (name already translated); `value` is a status id.
 * `bare` shows the glyph only (the name stays in the trigger's accessible name).
 * @param {{ statuses: { id: string, name: string, category: string, color?: string }[], value?: string | null,
 *   onChange: (id: string) => void } & PickerShell} p
 */
export function StatusPicker({ statuses, value, onChange, bare, ...shell }) {
  useKitStyles('issuefields', css);
  const t = useT();
  const cur = statuses.find((s) => s.id === value);
  const options = statuses.map((s) => ({
    id: s.id,
    label: s.name,
    leading: <StatusIcon category={s.category} color={s.color} label={s.name} decorative />,
  }));
  const trigger = (
    <FieldTrigger
      name={t('a11y.issue.status.trigger.aria', { name: cur?.name ?? '' })}
      bare={bare}
      text={cur?.name}
    >
      <StatusIcon category={cur?.category} color={cur?.color} label={cur?.name} decorative />
    </FieldTrigger>
  );
  return (
    <Picker
      {...shell}
      label={t('common.issue.status.label')}
      placeholder={t('common.issue.status.placeholder')}
      options={options}
      value={value}
      onChange={onChange}
      trigger={trigger}
    />
  );
}

/** Priority picker; `value` is the level 0 to 4. @param {{ value?: number, onChange: (level: number) => void } & PickerShell} p */
export function PriorityPicker({ value = 0, onChange, bare, ...shell }) {
  const t = useT();
  // i18n-key: common.glyph.priority_none.label
  const name = (/** @type {number} */ l) => t(PRIORITY_KEY[l] ?? PRIORITY_KEY[0]);
  const options = PRIORITY_LEVELS.map((l) => ({
    id: String(l),
    label: name(l),
    leading: <PriorityIcon level={l} decorative />,
  }));
  const trigger = (
    <FieldTrigger
      name={t('a11y.issue.priority.trigger.aria', { name: name(value) })}
      bare={bare}
      text={name(value)}
    >
      <PriorityIcon level={value} decorative />
    </FieldTrigger>
  );
  return (
    <Picker
      {...shell}
      label={t('common.issue.priority.label')}
      placeholder={t('common.issue.priority.placeholder')}
      options={options}
      value={String(value)}
      onChange={(v) => onChange(Number(v))}
      trigger={trigger}
    />
  );
}

/** @param {{ id: string, name: string, src?: string }} m */
const memberOption = (m) => ({
  id: m.id,
  label: m.name,
  leading: <Avatar id={m.id} name={m.name} src={m.src} size={16} decorative />,
});

/** Wraps a remote member search so the Unassigned option is always first. @param {any} load @param {any} none */
const withNone = (load, none) =>
  load &&
  ((/** @type {string} */ q, /** @type {any} */ ctx) =>
    load(q, ctx).then((/** @type {any[]} */ r) => [none, ...r.map(memberOption)]));

/** Assignee picker; `members` are `{ id, name, src? }`; value `null` is unassigned. @param {{ members: { id: string, name: string, src?: string }[], value?: string | null, onChange: (id: string | null) => void, load?: (q: string, ctx: { signal: AbortSignal }) => Promise<{ id: string, name: string, src?: string }[]> } & PickerShell} p */
export function AssigneePicker({ members, value, onChange, bare, load, ...shell }) {
  const t = useT();
  const none = t('common.state.unassigned.label');
  const cur = members.find((m) => m.id === value);
  const noneOption = { id: '', label: none, leading: <Avatar size={16} decorative /> };
  const options = [noneOption, ...members.map(memberOption)];
  const loadWithNone = useMemo(
    () => withNone(load, { id: '', label: none, leading: <Avatar size={16} decorative /> }),
    [load, none],
  );
  const trigger = (
    <FieldTrigger
      name={t('a11y.issue.assignee.trigger.aria', { name: cur?.name ?? none })}
      bare={bare}
      text={cur?.name ?? none}
    >
      <Avatar id={cur?.id} name={cur?.name} src={cur?.src} size={16} decorative />
    </FieldTrigger>
  );
  return (
    <Picker
      {...shell}
      load={loadWithNone}
      label={t('common.issue.assignee.label')}
      placeholder={t('common.issue.assignee.placeholder')}
      options={load ? undefined : options}
      value={value ?? ''}
      onChange={(v) => onChange(v || null)}
      trigger={trigger}
    />
  );
}

/** Label picker (multi); `labels` are `{ id, name, color }`. @param {{ labels: { id: string, name: string, color: string }[], value?: string[], onChange: (ids: string[]) => void } & PickerShell} p */
export function LabelPicker({ labels, value = [], onChange, bare: _bare, ...shell }) {
  useKitStyles('issuefields', css);
  const t = useT();
  const names = labels.filter((l) => value.includes(l.id)).map((l) => l.name);
  const options = labels.map((l) => ({
    id: l.id,
    label: l.name,
    leading: <span className="dq-labeldot" style={{ background: l.color }} aria-hidden="true" />,
  }));
  const shown = names.length ? names.join(', ') : t('common.issue.labels.add.label');
  const trigger = (
    <FieldTrigger
      name={t('a11y.issue.labels.trigger.aria', { names: shown })}
      icon="tag"
      text={shown}
    >
      {null}
    </FieldTrigger>
  );
  return (
    <Picker
      {...shell}
      multi
      label={t('common.issue.labels.label')}
      placeholder={t('common.issue.labels.placeholder')}
      options={options}
      value={value}
      onChange={onChange}
      trigger={trigger}
    />
  );
}
