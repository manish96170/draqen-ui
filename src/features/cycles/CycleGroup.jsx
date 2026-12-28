import { useT } from '@/platform';
import { Chip, ProgressBar, SimpleTable } from '@/ui-kit';
import { progressOf } from './cycles-model.js';

const TONE = /** @type {const} */ ({
  current: 'accent',
  upcoming: 'neutral',
  cooldown: 'warning',
  completed: 'success',
});
const ICON = { current: 'cycle', upcoming: 'calendar', cooldown: 'pause', completed: 'check' };

/** @param {ReturnType<typeof useT>} t @param {string} state */
const stateLabel = (t, state) =>
  // i18n-key: cycles.state.current.label, cycles.state.upcoming.label, cycles.state.cooldown.label, cycles.state.completed.label
  t(`cycles.state.${state}.label`);

/** @param {ReturnType<typeof useT>} t @param {string} state */
const groupTitle = (t, state) =>
  // i18n-key: cycles.list.group.current.title, cycles.list.group.upcoming.title, cycles.list.group.cooldown.title, cycles.list.group.completed.title
  t(`cycles.list.group.${state}.title`);

/** @param {{ cycle: import('./cycles-model.js').Cycle, t: ReturnType<typeof useT> }} p */
export const cycleName = ({ cycle, t }) =>
  cycle.name || t('cycles.cycle.number.label', { number: cycle.number });

/** One state group as a table; Enter or Space on a row opens the cycle.
 * @param {{ group: { state: 'current' | 'upcoming' | 'cooldown' | 'completed', items: any[] },
 *   fmt: ReturnType<typeof import('@/platform').useFormat>, onOpen: (id: string) => void }} props */
export function CycleGroup({ group, fmt, onOpen }) {
  const t = useT();
  const { state, items } = group;
  const title = groupTitle(t, state);
  const columns = [
    {
      id: 'name',
      header: t('cycles.col.name.label'),
      render: (/** @type {any} */ c) => (
        <span className="dq-cycles__name">{cycleName({ cycle: c, t })}</span>
      ),
    },
    {
      id: 'state',
      header: t('cycles.col.state.label'),
      render: () => <Chip tone={TONE[state]} icon={ICON[state]} label={stateLabel(t, state)} />,
    },
    {
      id: 'dates',
      header: t('cycles.col.dates.label'),
      render: (/** @type {any} */ c) =>
        t('cycles.cycle.dates.label', {
          start: fmt.date(new Date(c.starts_at)),
          end: fmt.date(new Date(c.ends_at)),
        }),
    },
    {
      id: 'progress',
      header: t('cycles.col.progress.label'),
      render: (/** @type {any} */ c) => (
        <div className="dq-cycles__progress">
          <ProgressBar
            value={progressOf(c)}
            label={t('cycles.cycle.progress.label', { name: cycleName({ cycle: c, t }) })}
            tone={state === 'completed' ? 'success' : 'accent'}
          />
        </div>
      ),
    },
    {
      id: 'scope',
      header: t('cycles.col.scope.label'),
      align: /** @type {const} */ ('end'),
      render: (/** @type {any} */ c) =>
        t('cycles.cycle.scope.label', {
          completed: fmt.number(c.counters?.completed_count ?? 0),
          scope: fmt.number(c.counters?.scope_count ?? 0),
        }),
    },
  ];
  return (
    <section className="dq-cycles__group" aria-label={title}>
      <h2 className="dq-cycles__group-title">{title}</h2>
      <SimpleTable label={title} columns={columns} rows={items} onRowClick={(c) => onOpen(c.id)} />
    </section>
  );
}
