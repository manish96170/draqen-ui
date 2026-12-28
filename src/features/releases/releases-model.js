// Pure helpers of the releases page: filtering, progress, scope labels and error mapping. No React.

/** @typedef {import('../../platform/api/generated/versions').PlanningVersion} Version */
/** @typedef {{ q: string, state: string }} Filters */

export const STATES = /** @type {const} */ (['planned', 'in_progress', 'released', 'archived']);
export const NO_FILTERS = /** @type {Filters} */ ({ q: '', state: 'active' });

/** @param {Filters} f */
export const isFiltered = (f) => f.q.trim() !== '' || f.state !== NO_FILTERS.state;

/** @param {Version[]} nodes @param {Filters} f @returns {Version[]} newest release date first, undated last */
export function filterVersions(nodes, f) {
  const q = f.q.trim().toLowerCase();
  return nodes
    .filter((v) =>
      f.state === 'all'
        ? true
        : f.state === 'active'
          ? v.state !== 'archived'
          : v.state === f.state,
    )
    .filter((v) => !q || v.name.toLowerCase().includes(q))
    .sort(
      (a, b) =>
        (b.release_date ?? '').localeCompare(a.release_date ?? '') || a.name.localeCompare(b.name),
    );
}

/** @param {Version} v @returns {number} 0..100 */
export function progressOf(v) {
  if (typeof v.progress_pct === 'number')
    return Math.max(0, Math.min(100, Math.round(v.progress_pct)));
  const total = v.issue_count ?? 0;
  return total > 0 ? Math.round(((v.done_count ?? 0) / total) * 100) : 0;
}

/** @param {any} nav @returns {{ id: string, key: string, name: string }[]} */
export const teamsOf = (nav) =>
  (nav?.sections ?? []).flatMap((/** @type {any} */ s) => s.teams ?? []);

/** @param {(key: string, p?: Record<string, unknown>) => string} t @param {Version} v @param {{ id: string, name: string }[]} teams */
export function scopeLabel(t, v, teams) {
  if (v.scope_type === 'team')
    return teams.find((x) => x.id === v.team_id)?.name ?? t('releases.scope.team.label');
  return v.scope_type === 'project'
    ? t('releases.scope.project.label')
    : t('releases.scope.workspace.label');
}

/** @param {(key: string, p?: Record<string, unknown>) => string} t @param {any} e a draqen error from the base query @returns {string} */
export function errorText(t, e) {
  switch (e?.code) {
    case 'version_name_taken':
      return t('releases.error.name_taken.body');
    case 'release_published':
      return t('releases.error.published.body');
    case 'version_conflict':
    case 'conflict':
      return t('releases.error.conflict.body');
    case 'validation_failed':
      return t('releases.error.invalid.body');
    default:
      return e?.status === 403
        ? t('releases.error.forbidden.body')
        : t('releases.error.generic.body');
  }
}

/** @typedef {{ name: string, description: string, start: string | null, end: string | null, state: Version['state'], team: string }} Form */

/** @param {Form} f body of createVersion */
export const createBody = (f) => ({
  name: f.name.trim(),
  scope_type: f.team ? 'team' : 'workspace',
  ...(f.team && { team_id: f.team }),
  ...(f.description.trim() && { description: f.description.trim() }),
  ...(f.start && { start_date: f.start }),
  ...(f.end && { release_date: f.end }),
});

/** @param {Version} v @param {Form} f body of updateVersion; sends the state only when it changed */
export const patchBody = (v, f) => ({
  expected_version: v.version,
  name: f.name.trim(),
  description: f.description.trim() || null,
  start_date: f.start,
  release_date: f.end,
  ...(f.state !== v.state && { state: /** @type {Version['state']} */ (f.state) }),
});
