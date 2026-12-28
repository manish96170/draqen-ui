import { useFormat, useT } from '@/platform';
import { Banner, Chip, Drawer, EmptyState, ProgressBar, Skeleton, StatTile } from '@/ui-kit';
import { versionsApi } from './api.js';
import { progressOf } from './releases-model.js';
import { ReleaseActions } from './ReleaseActions.jsx';
import { ReleaseIssues } from './ReleaseIssues.jsx';
import { stateLabel } from './ReleaseFormDialog.jsx';
import { useQuery } from './use-query.js';

/** @param {ReturnType<typeof useT>} t @param {string} id */
const tileLabel = (t, id) =>
  // i18n-key: releases.detail.issues.label, releases.detail.done.label, releases.detail.unresolved.label, releases.detail.hidden.label
  t(`releases.detail.${id}.label`);

/** @param {{ release: import('./releases-model.js').Version, teams: { id: string, name: string }[], permissions: string[],
 *   onClose: () => void, onChanged: () => unknown }} props */
function Body({ release, teams, permissions, onClose, onChanged }) {
  const t = useT();
  const fmt = useFormat();
  const tiles = [
    ['issues', release.issue_count],
    ['done', release.done_count],
    ['unresolved', release.unresolved_count],
    ['hidden', release.hidden_count],
  ];
  return (
    <div className="dq-releases__detail">
      <p className="dq-releases__muted">
        <Chip tone="neutral" label={stateLabel(t, release.state)} />{' '}
        {release.release_date
          ? t('releases.detail.date.label', {
              date: fmt.dateOnly(release.release_date.slice(0, 10)),
            })
          : t('releases.detail.no_date.label')}
      </p>
      {release.description && <p>{release.description}</p>}
      <ProgressBar
        value={progressOf(release)}
        label={t('releases.row.progress.label', { name: release.name })}
        tone={release.state === 'released' ? 'success' : 'accent'}
      />
      <section className="dq-releases__stats" aria-label={t('releases.detail.stats.aria')}>
        {tiles.map(([id, n]) => (
          <StatTile
            key={String(id)}
            label={tileLabel(t, String(id))}
            value={fmt.number(Number(n ?? 0))}
          />
        ))}
      </section>
      <ReleaseIssues id={release.id} />
      <ReleaseActions
        release={release}
        teams={teams}
        permissions={permissions}
        onClose={onClose}
        onChanged={onChanged}
      />
    </div>
  );
}

/** Detail drawer of one release (getPlanningVersion); closed while `id` is null.
 * @param {{ id: string | null, teams: { id: string, name: string }[], permissions: string[], onClose: () => void,
 *   onChanged: () => unknown }} props */
export function ReleaseDrawer({ id, teams, permissions, onClose, onChanged }) {
  const t = useT();
  const q = useQuery(versionsApi.getPlanningVersion, { id }, { skip: !id });
  const release = q.data;
  const change = async () => {
    await q.refetch();
    await onChanged();
  };
  return (
    <Drawer
      open={id !== null}
      onOpenChange={(o) => !o && onClose()}
      title={release?.name ?? t('releases.page.title')}
      size="md"
      closeLabel={t('releases.detail.close.label')}
    >
      {q.loading && <Skeleton lines={5} />}
      {q.error && !release && (
        <EmptyState compact tone="error" title={t('releases.detail.error.body')} />
      )}
      {release && (
        <>
          <Banner tone="info">{t('releases.unavailable.hint')}</Banner>
          <Body
            release={release}
            teams={teams}
            permissions={permissions}
            onClose={onClose}
            onChanged={change}
          />
        </>
      )}
    </Drawer>
  );
}
