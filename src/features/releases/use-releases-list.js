import { useMemo } from 'react';
import { navigationApi, versionsApi } from './api.js';
import { teamsOf } from './releases-model.js';
import { useQuery } from './use-query.js';

/** All versions, archived ones included: the page filters on the client. The navigation only names the teams. */
export function useReleasesList() {
  const list = useQuery(versionsApi.listVersions, { includeArchived: true, first: 100 });
  const nav = useQuery(navigationApi.getNavigation, {});
  const nodes = useMemo(() => list.data?.nodes ?? [], [list.data]);
  const teams = useMemo(() => teamsOf(nav.data), [nav.data]);
  return {
    nodes,
    teams,
    loading: list.loading,
    failed: Boolean(list.error && !list.data),
    forbidden: list.error?.status === 403,
    more: Boolean(list.data?.page_info?.has_next_page),
    refetch: list.refetch,
  };
}
