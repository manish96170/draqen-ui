// Pure helpers of the cycles page: grouping, progress and error mapping. No React.

/** @typedef {import('../../platform/api/generated/cycles').Cycle} Cycle */

export const GROUPS = /** @type {const} */ (['current', 'upcoming', 'cooldown', 'completed']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** @param {Cycle[]} nodes @returns {{ state: typeof GROUPS[number], items: Cycle[] }[]} non-empty groups; newest first, upcoming soonest first */
export function groupCycles(nodes) {
  return GROUPS.map((state) => ({
    state,
    items: nodes
      .filter((c) => c.state === state)
      .sort((a, b) => (state === 'upcoming' ? a.number - b.number : b.number - a.number)),
  })).filter((g) => g.items.length > 0);
}

/** @param {Cycle} c @returns {number} 0..100 */
export function progressOf(c) {
  const scope = c.counters?.scope_count ?? 0;
  return scope > 0 ? Math.round(((c.counters?.completed_count ?? 0) / scope) * 100) : 0;
}

/** @param {string} iso @returns {string} the calendar day, YYYY-MM-DD */
export const dayOf = (iso) => iso.slice(0, 10);

/** @param {string} day YYYY-MM-DD @returns {string} */
export const startOfDay = (day) => `${day}T00:00:00Z`;

/** @param {string} key @param {{ id: string, key: string }[]} teams @returns {string | null} the team id */
export function teamIdOf(key, teams) {
  const hit = teams.find((t) => t.key.toLowerCase() === key.toLowerCase());
  return hit ? hit.id : UUID.test(key) ? key : null;
}

/** @param {any} nav @returns {{ id: string, key: string, name: string }[]} */
export const teamsOf = (nav) =>
  (nav?.sections ?? []).flatMap((/** @type {any} */ s) => s.teams ?? []);

/** @param {(key: string, params?: Record<string, unknown>) => string} t @param {any} e a draqen error from the base query @returns {string} */
export function errorText(t, e) {
  switch (e?.code) {
    case 'cycles_disabled':
      return t('cycles.error.disabled.body');
    case 'cycle_overlap':
      return t('cycles.error.overlap.body');
    case 'cycle_started':
      return t('cycles.error.started.body');
    case 'cycle_has_issues':
      return t('cycles.error.has_issues.body');
    case 'version_conflict':
    case 'conflict':
      return t('cycles.error.conflict.body');
    default:
      return e?.status === 403 ? t('cycles.error.forbidden.body') : t('cycles.error.generic.body');
  }
}
