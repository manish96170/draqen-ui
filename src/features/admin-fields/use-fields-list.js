import { useMemo } from 'react';
import { fieldsApi } from './api.js';
import { useQuery } from './use-query.js';

/** All field definitions, archived ones included: the page filters on the client. */
export function useFieldsList() {
  const list = useQuery(fieldsApi.listFields, { includeArchived: true, first: 250 });
  const nodes = useMemo(() => list.data?.nodes ?? [], [list.data]);
  return {
    nodes,
    loading: list.loading,
    failed: Boolean(list.error && !list.data),
    forbidden: list.error?.status === 403,
    more: Boolean(list.data?.page_info?.has_next_page),
    refetch: list.refetch,
  };
}
