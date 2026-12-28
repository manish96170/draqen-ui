import { useFormat, useT } from '@/platform';
import { Banner, Drawer, EmptyState, Skeleton, StatTile } from '@/ui-kit';
import { cyclesApi } from './api.js';
import { cycleName } from './CycleGroup.jsx';
import { CapacitySection } from './CapacitySection.jsx';
import { CycleActions } from './CycleActions.jsx';
import { useQuery } from './use-query.js';

/** @param {ReturnType<typeof useT>} t @param {string} id */
const counterLabel = (t, id) =>
  // i18n-key: cycles.detail.scope.label, cycles.detail.started.label, cycles.detail.completed.label, cycles.detail.canceled.label, cycles.detail.added.label, cycles.detail.removed.label
  t(`cycles.detail.${id}.label`);

/** @param {{ cycle: import('./cycles-model.js').Cycle }} props */
function Counters({ cycle }) {
  const t = useT();
  const fmt = useFormat();
  const c = cycle.counters ?? {};
  const tiles = [
    ['scope', c.scope_count],
    ['started', c.started_count],
    ['completed', c.completed_count],
    ['canceled', c.canceled_count],
    ['added', c.scope_added_count],
    ['removed', c.scope_removed_count],
  ];
  return (
    <section className="dq-cycles__stats" aria-label={t('cycles.detail.stats.aria')}>
      {tiles.map(([id, n]) => (
        <StatTile
          key={String(id)}
          label={counterLabel(t, String(id))}
          value={fmt.number(Number(n ?? 0))}
        />
      ))}
    </section>
  );
}

/** @param {{ cycle: import('./cycles-model.js').Cycle, permissions: string[], onClose: () => void, onChanged: () => unknown }} props */
function Body({ cycle, permissions, onClose, onChanged }) {
  const t = useT();
  const fmt = useFormat();
  return (
    <div className="dq-cycles__detail">
      <p className="dq-cycles__muted">
        {t('cycles.cycle.dates.label', {
          start: fmt.date(new Date(cycle.starts_at)),
          end: fmt.date(new Date(cycle.ends_at)),
        })}
        {' · '}
        {t('cycles.detail.cooldown.label', { date: fmt.date(new Date(cycle.cooldown_ends_at)) })}
      </p>
      {cycle.description && <p>{cycle.description}</p>}
      <Counters cycle={cycle} />
      <CapacitySection cycleId={cycle.id} />
      <CycleActions
        cycle={cycle}
        permissions={permissions}
        onClose={onClose}
        onChanged={onChanged}
      />
    </div>
  );
}

/** Detail drawer of one cycle (getCycle); closed while `cycleId` is null.
 * @param {{ cycleId: string | null, permissions: string[], onClose: () => void, onChanged: () => unknown }} props */
export function CycleDrawer({ cycleId, permissions, onClose, onChanged }) {
  const t = useT();
  const q = useQuery(cyclesApi.getCycle, { id: cycleId }, { skip: !cycleId });
  const cycle = q.data;
  const title = cycle ? cycleName({ cycle, t }) : t('cycles.page.title');
  return (
    <Drawer
      open={cycleId !== null}
      onOpenChange={(o) => !o && onClose()}
      title={title}
      size="md"
      closeLabel={t('cycles.detail.close.label')}
    >
      {q.loading && <Skeleton lines={5} />}
      {q.error && !cycle && (
        <EmptyState compact tone="error" title={t('cycles.detail.error.body')} />
      )}
      {cycle && (
        <>
          <Banner tone="info">{t('cycles.unavailable.hint')}</Banner>
          <Body cycle={cycle} permissions={permissions} onClose={onClose} onChanged={onChanged} />
        </>
      )}
    </Drawer>
  );
}
