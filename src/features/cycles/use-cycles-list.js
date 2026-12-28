import { useMemo } from 'react';
import { cyclesApi, navigationApi } from './api.js';
import { groupCycles, teamIdOf, teamsOf } from './cycles-model.js';
import { useQuery } from './use-query.js';

const PAGE_SIZE = 100;

/** Resolves the team key to its id through the navigation, then lists its cycles. @param {string} teamKey */
export function useCyclesList(teamKey) {
  const nav = useQuery(navigationApi.getNavigation, {});
  const teams = useMemo(() => teamsOf(nav.data), [nav.data]);
  const teamId = teamIdOf(teamKey, teams);
  const list = useQuery(
    cyclesApi.listCycles,
    { teamId, first: PAGE_SIZE, order: 'starts_at_desc' },
    { skip: !teamId },
  );
  const nodes = useMemo(() => list.data?.nodes ?? [], [list.data]);
  const groups = useMemo(() => groupCycles(nodes), [nodes]);
  const failed = Boolean((nav.error && !nav.data) || list.error || (nav.data && !teamId));
  const forbidden = [nav.error, list.error].some((e) => e?.status === 403);
  const loading = !failed && (nav.loading || (teamId !== null && list.loading));
  const team = teams.find((x) => x.key.toLowerCase() === teamKey.toLowerCase());
  const retry = () => {
    void nav.refetch();
    if (teamId) void list.refetch();
  };
  return {
    forbidden,
    teamId,
    team,
    nodes,
    groups,
    failed,
    loading,
    retry,
    refetch: list.refetch,
    more: Boolean(list.data?.page_info?.has_next_page),
  };
}
