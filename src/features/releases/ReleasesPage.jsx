import { useMemo, useState } from 'react';
import { selectSession, useInstallStyles, useNamespaces, useSelector, useT } from '@/platform';
import { Banner, Button, EmptyState, Skeleton, StatusScreen, ToastProvider } from '@/ui-kit';
import { ReleaseDrawer } from './ReleaseDrawer.jsx';
import { ReleaseFormDialog } from './ReleaseFormDialog.jsx';
import { ReleasesTable } from './ReleasesTable.jsx';
import { ReleasesToolbar } from './ReleasesToolbar.jsx';
import { NO_FILTERS, filterVersions, isFiltered } from './releases-model.js';
import { useReleasesList } from './use-releases-list.js';
import css from './releases.css?dq';

/** @param {{ filtered: boolean, canManage: boolean }} props */
function Empty({ filtered, canManage }) {
  const t = useT();
  if (filtered)
    return (
      <EmptyState
        icon="search"
        title={t('releases.empty.filtered.title')}
        description={t('releases.empty.filtered.body')}
      />
    );
  return (
    <EmptyState
      icon="tag"
      title={t('releases.empty.title')}
      description={canManage ? t('releases.empty.body') : t('releases.empty.readonly.body')}
    />
  );
}

/** @param {{ d: ReturnType<typeof useReleasesList>, permissions: string[] }} props */
function Loaded({ d, permissions }) {
  const t = useT();
  const [filters, setFilters] = useState(NO_FILTERS);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState(/** @type {string | null} */ (null));
  const rows = useMemo(() => filterVersions(d.nodes, filters), [d.nodes, filters]);
  return (
    <>
      <ReleasesToolbar
        filters={filters}
        onChange={(p) => setFilters({ ...filters, ...p })}
        permissions={permissions}
        onCreate={() => setCreating(true)}
      />
      <p className="dq-releases__muted" role="status">
        {t('releases.page.summary', { count: rows.length })}
      </p>
      <Banner tone="info" title={t('releases.unavailable.banner.title')}>
        {t('releases.unavailable.banner.body')}
      </Banner>
      {d.more && (
        <Banner tone="warning">{t('releases.more.banner.body', { count: d.nodes.length })}</Banner>
      )}
      {rows.length === 0 ? (
        <Empty filtered={isFiltered(filters)} canManage={permissions.includes('version.manage')} />
      ) : (
        <ReleasesTable rows={rows} teams={d.teams} onOpen={setOpenId} selected={openId} />
      )}
      {creating && (
        <ReleaseFormDialog
          release={null}
          teams={d.teams}
          onClose={() => setCreating(false)}
          onDone={d.refetch}
        />
      )}
      <ReleaseDrawer
        id={openId}
        teams={d.teams}
        permissions={permissions}
        onClose={() => setOpenId(null)}
        onChanged={d.refetch}
      />
    </>
  );
}

function Body() {
  const t = useT();
  const { permissions } = useSelector(selectSession);
  const d = useReleasesList();
  if (d.loading) return <Skeleton lines={8} />;
  if (d.forbidden) return <StatusScreen kind="forbidden" />;
  if (d.failed)
    return (
      <EmptyState
        tone="error"
        title={t('releases.error.load.title')}
        description={t('releases.error.generic.body')}
        action={<Button onPress={d.refetch}>{t('releases.error.retry.label')}</Button>}
      />
    );
  return <Loaded d={d} permissions={permissions} />;
}

/** The `/releases` page: planning versions with their issue scope. */
export default function ReleasesPage() {
  useNamespaces(['releases']);
  useInstallStyles('releases', css);
  const t = useT();
  return (
    <ToastProvider>
      <div className="dq-releases">
        <h1 className="dq-releases__title">{t('releases.page.title')}</h1>
        <Body />
      </div>
    </ToastProvider>
  );
}
