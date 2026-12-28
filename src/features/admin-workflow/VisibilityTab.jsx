import { useMemo, useState } from 'react';
import { useLocale, useT } from '@/platform';
import { Banner, EmptyState, PermissionGate, Select, Skeleton } from '@/ui-kit';
import { navigationApi, statusesApi } from './api.js';
import {
  docOf,
  isHiddenFor,
  sortStatuses,
  statusName,
  teamsOf,
  withHidden,
} from './workflows-model.js';
import { useMutation, useQuery } from './use-query.js';
import { useWorkflowAction } from './use-workflow-action.js';
import { Toggle } from './Toggle.jsx';

const AUDIENCES = /** @type {const} */ (['customer', 'guest']);

/** @param {(k: string) => string} t @param {'customer' | 'guest'} who @returns {{ hide: string, hidden: string }} */
const wording = (t, who) =>
  who === 'customer'
    ? {
        hide: t('admin_workflows.visibility.hide_customer.label'),
        hidden: t('admin_workflows.visibility.hidden_customer.label'),
      }
    : {
        hide: t('admin_workflows.visibility.hide_guest.label'),
        hidden: t('admin_workflows.visibility.hidden_guest.label'),
      };

/** @param {{ who: 'customer' | 'guest', name: string, on: boolean, busy: boolean, permissions: string[], onChange: (on: boolean) => void }} props */
function Audience({ who, name, on, busy, permissions, onChange }) {
  const t = useT();
  const w = wording(t, who);
  return (
    <PermissionGate
      permissions={permissions}
      perm="workflow.status.visibility.manage"
      mode="replace"
      fallback={<span className="dq-wf__muted">{on ? w.hidden : '-'}</span>}
    >
      <Toggle
        label={w.hide}
        aria-label={`${w.hide}: ${name}`}
        checked={on}
        disabled={busy}
        onChange={onChange}
      />
    </PermissionGate>
  );
}

/** One status for one team: a switch per audience that hides the status (getStatusVisibility, putStatusVisibility).
 * @param {{ status: any, teamId: string, permissions: string[], name: string }} props */
function StatusVisibilityRow({ status, teamId, permissions, name }) {
  const t = useT();
  const q = useQuery(statusesApi.getStatusVisibility, { id: status.id, teamId });
  const put = useMutation(statusesApi.putStatusVisibility);
  const act = useWorkflowAction('admin_workflows.visibility.saved.toast', q.refetch);
  const hidden = q.data?.hidden_for ?? [];
  const change = (/** @type {string} */ who, /** @type {boolean} */ on) =>
    act.submit(
      () =>
        put({
          id: status.id,
          statusVisibility: { team_id: teamId, hidden_for: withHidden(hidden, who, on) },
        }),
      {},
      `${status.id}:${teamId}:${who}:${on}`,
    );
  if (q.loading)
    return (
      <li>
        <Skeleton lines={1} />
      </li>
    );
  return (
    <li className="dq-wf__vis">
      <span className="dq-wf__name">{name}</span>
      {q.error && !q.data ? (
        <span role="alert">{t('admin_workflows.visibility.error.title')}</span>
      ) : (
        AUDIENCES.map((who) => (
          <Audience
            key={who}
            who={who}
            name={name}
            on={isHiddenFor(hidden, who)}
            busy={act.busy}
            permissions={permissions}
            onChange={(on) => change(who, on)}
          />
        ))
      )}
      {act.error && <span role="alert">{act.error}</span>}
    </li>
  );
}

/** Status visibility per team for the statuses of the open workflow (`/admin/statuses`).
 * @param {{ workflow: any | null, permissions: string[] }} props */
export function VisibilityTab({ workflow, permissions }) {
  const t = useT();
  const { locale } = useLocale();
  const nav = useQuery(navigationApi.getNavigation, {});
  const teams = useMemo(() => teamsOf(nav.data), [nav.data]);
  const [picked, setPicked] = useState('');
  const teamId = picked || teams[0]?.id || '';
  if (!workflow)
    return (
      <EmptyState
        compact
        icon="list"
        title={t('admin_workflows.visibility.nowf.title')}
        description={t('admin_workflows.visibility.nowf.body')}
      />
    );
  const sts = sortStatuses(docOf(workflow).statuses);
  return (
    <section className="dq-wf__section" aria-label={t('admin_workflows.visibility.title')}>
      <Banner tone="info">{t('admin_workflows.visibility.info.body')}</Banner>
      <Select
        className="dq-wf__select"
        aria-label={t('admin_workflows.visibility.team.label')}
        options={teams.map((x) => ({ id: x.id, label: x.name }))}
        value={teamId}
        onChange={setPicked}
      />
      {teamId === '' ? (
        <EmptyState compact title={t('admin_workflows.visibility.noteam.title')} />
      ) : (
        <ul className="dq-wf__list" aria-label={t('admin_workflows.visibility.list.aria')}>
          {sts.map((s) => (
            <StatusVisibilityRow
              key={`${teamId}:${s.id}`}
              status={s}
              teamId={teamId}
              permissions={permissions}
              name={statusName(sts, s.id, locale)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
