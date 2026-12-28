import { useFormat, useT } from '@/platform';
import { EmptyState, SimpleTable, Skeleton } from '@/ui-kit';
import { cyclesApi } from './api.js';
import { capacityColumns } from './capacity-columns.jsx';
import { useQuery } from './use-query.js';

/** Read-only capacity of a cycle (getCycleCapacity); editing needs putCycleCapacity, not mounted yet.
 * @param {{ cycleId: string }} props */
export function CapacitySection({ cycleId }) {
  const t = useT();
  const fmt = useFormat();
  const q = useQuery(cyclesApi.getCycleCapacity, { id: cycleId });
  if (q.loading) return <Skeleton lines={3} />;
  if (q.error && !q.data)
    return <EmptyState compact tone="error" title={t('cycles.error.generic.body')} />;
  const rows = q.data?.rows ?? [];
  return (
    <section aria-label={t('cycles.capacity.title')}>
      <h3>{t('cycles.capacity.title')}</h3>
      {rows.length === 0 ? (
        <p className="dq-cycles__muted">{t('cycles.capacity.empty.body')}</p>
      ) : (
        <>
          <p className="dq-cycles__muted">
            {t('cycles.capacity.total.label', {
              planned: fmt.number(q.data.planned_total),
              capacity: fmt.number(q.data.capacity_total),
            })}
          </p>
          <SimpleTable
            label={t('cycles.capacity.table.aria')}
            columns={capacityColumns(t, fmt)}
            rows={rows}
            getRowId={(r) => r.user_id}
          />
        </>
      )}
    </section>
  );
}
