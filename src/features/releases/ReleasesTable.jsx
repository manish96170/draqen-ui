import { useFormat, useT } from '@/platform';
import { Chip, ProgressBar, SimpleTable } from '@/ui-kit';
import { progressOf, scopeLabel } from './releases-model.js';
import { stateLabel } from './ReleaseFormDialog.jsx';

const TONE = /** @type {const} */ ({
  planned: 'neutral',
  in_progress: 'accent',
  released: 'success',
  archived: 'warning',
});
const ICON = { planned: 'clock', in_progress: 'cycle', released: 'check', archived: 'folder' };

/** @param {ReturnType<typeof useT>} t @param {ReturnType<typeof useFormat>} fmt @param {{ id: string, name: string }[]} teams */
function columnsOf(t, fmt, teams) {
  return [
    {
      id: 'name',
      header: t('releases.col.name.label'),
      render: (/** @type {any} */ v) => <span className="dq-releases__name">{v.name}</span>,
    },
    {
      id: 'scope',
      header: t('releases.col.scope.label'),
      render: (/** @type {any} */ v) => scopeLabel(t, v, teams),
    },
    {
      id: 'state',
      header: t('releases.col.state.label'),
      render: (/** @type {any} */ v) => (
        <Chip
          tone={TONE[/** @type {'planned'} */ (v.state)]}
          icon={ICON[/** @type {'planned'} */ (v.state)]}
          label={stateLabel(t, v.state)}
        />
      ),
    },
    {
      id: 'date',
      header: t('releases.col.date.label'),
      render: (/** @type {any} */ v) =>
        v.release_date
          ? fmt.dateOnly(v.release_date.slice(0, 10))
          : t('releases.col.no_date.label'),
    },
    {
      id: 'progress',
      header: t('releases.col.progress.label'),
      render: (/** @type {any} */ v) => (
        <div className="dq-releases__progress">
          <ProgressBar
            value={progressOf(v)}
            label={t('releases.row.progress.label', { name: v.name })}
            tone={v.state === 'released' ? 'success' : 'accent'}
          />
        </div>
      ),
    },
    {
      id: 'issues',
      header: t('releases.col.issues.label'),
      align: /** @type {const} */ ('end'),
      render: (/** @type {any} */ v) =>
        t('releases.row.issues.label', {
          done: fmt.number(v.done_count ?? 0),
          total: fmt.number(v.issue_count ?? 0),
        }),
    },
  ];
}

/** Releases table; Enter or Space on a row opens the release.
 * @param {{ rows: import('./releases-model.js').Version[], teams: { id: string, name: string }[], onOpen: (id: string) => void,
 *   selected?: string | null }} props */
export function ReleasesTable({ rows, teams, onOpen, selected }) {
  const t = useT();
  const fmt = useFormat();
  const columns = columnsOf(t, fmt, teams);
  return (
    <div data-tour-id="releases.list.table">
      <SimpleTable
        label={t('releases.table.aria')}
        columns={columns}
        rows={rows}
        onRowClick={(v) => onOpen(v.id)}
        selectedId={selected ?? undefined}
      />
    </div>
  );
}
