import { useCallback, useMemo } from 'react';
import { customersApi } from './api.js';
import { listArgs } from './customers-model.js';
import { useDebounced } from './use-debounced.js';
import { useMorePages } from './use-more-pages.js';
import { useQuery } from './use-query.js';

/** The first page through the cache, further pages appended on demand. The search text is debounced; changing the
 * search, the sort or the archived switch starts again from the first page.
 * @param {import('./customers-model.js').Filters} filters @param {string[]} permissions */
export function useCustomersList(filters, permissions) {
  const q = useDebounced(filters.q, 250);
  const { state, orderBy, orderDir } = filters;
  const args = useMemo(
    () => listArgs({ q, state, orderBy, orderDir }, permissions),
    [q, state, orderBy, orderDir, permissions],
  );
  const list = useQuery(customersApi.listCustomers, args);
  const pages = useMorePages(args, JSON.stringify(args), list.data?.page_info);
  const { refetch } = list;
  const { reset } = pages;
  const reload = useCallback(async () => {
    reset();
    await refetch();
  }, [refetch, reset]);
  return {
    nodes: useMemo(() => [...(list.data?.nodes ?? []), ...pages.nodes], [list.data, pages.nodes]),
    total: list.data?.page_info?.total_count ?? list.data?.total_count ?? null,
    loading: list.loading,
    failed: Boolean(list.error && !list.data),
    forbidden: list.error?.status === 403,
    more: pages.more,
    paging: pages.paging,
    loadMore: pages.loadMore,
    refetch: reload,
  };
}
