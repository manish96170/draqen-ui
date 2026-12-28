import { useMemo, useState } from 'react';
import { useT } from '@/platform';
import {
  Banner,
  Button,
  EmptyState,
  PermissionGate,
  Select,
  SimpleTable,
  Skeleton,
} from '@/ui-kit';
import { configsApi, navigationApi } from './api.js';
import { DiscardDraftDialog } from './DiscardDraftDialog.jsx';
import { teamsOf } from './fields-model.js';
import { matrixColumns } from './matrix-columns.jsx';
import { useQuery } from './use-query.js';

/** @param {{ error: any, retry: () => unknown }} props */
function MatrixError({ error, retry }) {
  const t = useT();
  if (error.status === 403)
    return <EmptyState tone="error" title={t('admin_fields.error.forbidden.body')} />;
  return (
    <EmptyState
      tone="error"
      title={t('admin_fields.matrix.error.title')}
      description={t('admin_fields.error.generic.body')}
      action={<Button onPress={retry}>{t('admin_fields.error.retry.label')}</Button>}
    />
  );
}

/** @param {{ draft: any, permissions: string[], onDiscard: () => void }} props */
function DraftBanner({ draft, permissions, onDiscard }) {
  const t = useT();
  return (
    <Banner tone="warning" title={t('admin_fields.matrix.draft.title')}>
      {t('admin_fields.matrix.draft.body', { count: draft.changed_cells ?? 0 })}
      <PermissionGate permissions={permissions} perm="field.config.edit">
        <Button onPress={onDiscard}>{t('admin_fields.matrix.discard.open.label')}</Button>
      </PermissionGate>
    </Banner>
  );
}

/** Read-only configuration matrix (getFieldConfigMatrix) at the workspace or one team. Editing, validating and
 * publishing the draft are not part of this page yet; a pending draft can be discarded.
 * @param {{ permissions: string[] }} props */
export function ConfigMatrix({ permissions }) {
  const t = useT();
  const nav = useQuery(navigationApi.getNavigation, {});
  const teams = useMemo(() => teamsOf(nav.data), [nav.data]);
  const [scope, setScope] = useState('workspace');
  const [asking, setAsking] = useState(false);
  const team = scope === 'workspace' ? undefined : scope;
  const q = useQuery(configsApi.getFieldConfigMatrix, {
    scope: team ? 'team' : 'workspace',
    ...(team && { teamId: team }),
  });
  const scopes = [
    { id: 'workspace', label: t('admin_fields.matrix.scope.workspace.label') },
    ...teams.map((x) => ({ id: x.id, label: x.name })),
  ];
  if (q.loading) return <Skeleton lines={6} />;
  if (q.error && !q.data) return <MatrixError error={q.error} retry={q.refetch} />;
  const rows = (q.data?.rows ?? []).filter((/** @type {any} */ r) => !r.archived);
  return (
    <section className="dq-fields__detail" aria-label={t('admin_fields.matrix.title')}>
      <div className="dq-fields__bar">
        <Select
          className="dq-fields__select"
          aria-label={t('admin_fields.matrix.scope.label')}
          options={scopes}
          value={scope}
          onChange={setScope}
        />
        <p className="dq-fields__muted">{t('admin_fields.matrix.readonly.hint')}</p>
      </div>
      {q.data?.draft && (
        <DraftBanner
          draft={q.data.draft}
          permissions={permissions}
          onDiscard={() => setAsking(true)}
        />
      )}
      {rows.length === 0 ? (
        <EmptyState compact title={t('admin_fields.matrix.empty.title')} />
      ) : (
        <SimpleTable
          label={t('admin_fields.matrix.table.aria')}
          columns={matrixColumns(t)}
          rows={rows}
          getRowId={(r) => r.field}
        />
      )}
      <DiscardDraftDialog open={asking} onOpenChange={setAsking} onDone={q.refetch} />
    </section>
  );
}
