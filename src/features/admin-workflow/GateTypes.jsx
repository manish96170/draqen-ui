import { useT } from '@/platform';
import { EmptyState, PermissionGate, SimpleTable, Skeleton } from '@/ui-kit';
import { gatesApi } from './api.js';
import { useQuery } from './use-query.js';

/** @param {{ nodes: any[] }} props */
function Table({ nodes }) {
  const t = useT();
  const columns = [
    {
      id: 'key',
      header: t('admin_workflows.gates.col.key.label'),
      render: (/** @type {any} */ g) => <code>{g.key}</code>,
    },
    {
      id: 'on',
      header: t('admin_workflows.gates.col.applies.label'),
      render: (/** @type {any} */ g) => g.applicable_on.join(', '),
    },
    {
      id: 'available',
      header: t('admin_workflows.gates.col.available.label'),
      render: (/** @type {any} */ g) =>
        g.available === false
          ? t('admin_workflows.gates.unavailable.label')
          : t('admin_workflows.gates.available.label'),
    },
  ];
  return (
    <SimpleTable
      label={t('admin_workflows.gates.table.aria')}
      columns={columns}
      rows={nodes}
      getRowId={(g) => g.key}
    />
  );
}

function Body() {
  const t = useT();
  const q = useQuery(gatesApi.listGateTypes, undefined);
  if (q.loading) return <Skeleton lines={3} />;
  if (q.error && !q.data)
    return <EmptyState compact tone="error" title={t('admin_workflows.gates.error.title')} />;
  return <Table nodes={q.data?.nodes ?? []} />;
}

/** The gate types the workspace can use on a transition (listGateTypes), read only.
 * @param {{ permissions: string[] }} props */
export function GateTypes({ permissions }) {
  const t = useT();
  return (
    <PermissionGate permissions={permissions} perm="gate.read">
      <section className="dq-wf__section" aria-label={t('admin_workflows.gates.title')}>
        <h2 className="dq-wf__h2">{t('admin_workflows.gates.title')}</h2>
        <Body />
      </section>
    </PermissionGate>
  );
}
