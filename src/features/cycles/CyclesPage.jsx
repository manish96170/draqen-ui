import { useState } from 'react';
import {
  selectSession,
  useFormat,
  useInstallStyles,
  useNamespaces,
  useParams,
  useSelector,
  useT,
} from '@/platform';
import {
  Banner,
  Button,
  EmptyState,
  PermissionGate,
  Skeleton,
  StatusScreen,
  ToastProvider,
} from '@/ui-kit';
import { CreateCycleDialog } from './CreateCycleDialog.jsx';
import { CycleDrawer } from './CycleDrawer.jsx';
import { CycleGroup } from './CycleGroup.jsx';
import { useCyclesList } from './use-cycles-list.js';
import css from './cycles.css?dq';

/** @param {{ canManage: boolean }} props */
function Empty({ canManage }) {
  const t = useT();
  return (
    <EmptyState
      icon="cycle"
      title={t('cycles.empty.title')}
      description={canManage ? t('cycles.empty.body') : t('cycles.empty.readonly.body')}
    />
  );
}

/** @param {{ teamKey: string }} props */
function Loaded({ teamKey }) {
  const t = useT();
  const fmt = useFormat();
  const { permissions } = useSelector(selectSession);
  const d = useCyclesList(teamKey);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState(/** @type {string | null} */ (null));
  if (d.loading) return <Skeleton lines={6} />;
  if (d.forbidden) return <StatusScreen kind="forbidden" />;
  if (d.failed || !d.teamId)
    return (
      <EmptyState
        tone="error"
        title={t('cycles.error.load.title')}
        description={t('cycles.error.generic.body')}
        action={<Button onPress={d.retry}>{t('cycles.error.retry.label')}</Button>}
      />
    );
  return (
    <>
      <div className="dq-cycles__head">
        <p className="dq-cycles__summary" role="status">
          {t('cycles.page.summary', { count: d.nodes.length, team: d.team?.name ?? teamKey })}
        </p>
        <PermissionGate permissions={permissions} perm="cycle.manage">
          <Button variant="primary" icon="plus" onPress={() => setCreating(true)}>
            {t('cycles.create.open.label')}
          </Button>
        </PermissionGate>
      </div>
      <Banner tone="info" title={t('cycles.unavailable.banner.title')}>
        {t('cycles.unavailable.banner.body')}
      </Banner>
      {d.more && (
        <Banner tone="warning">{t('cycles.more.banner.body', { count: d.nodes.length })}</Banner>
      )}
      {d.groups.length === 0 ? (
        <Empty canManage={permissions.includes('cycle.manage')} />
      ) : (
        d.groups.map((g) => <CycleGroup key={g.state} group={g} fmt={fmt} onOpen={setOpenId} />)
      )}
      <CreateCycleDialog
        open={creating}
        onOpenChange={setCreating}
        teamId={d.teamId}
        onDone={d.refetch}
      />
      <CycleDrawer
        cycleId={openId}
        permissions={permissions}
        onClose={() => setOpenId(null)}
        onChanged={d.refetch}
      />
    </>
  );
}

/** The `/team/:team/cycles` page. */
export default function CyclesPage() {
  useNamespaces(['cycles']);
  useInstallStyles('cycles', css);
  const t = useT();
  const { team } = useParams();
  return (
    <ToastProvider>
      <div className="dq-cycles">
        <h1 className="dq-cycles__title">{t('cycles.page.title')}</h1>
        <Loaded teamKey={team} />
      </div>
    </ToastProvider>
  );
}
