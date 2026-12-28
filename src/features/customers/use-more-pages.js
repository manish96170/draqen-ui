import { useState } from 'react';
import { useDispatch } from '@/platform';
import { customersApi } from './api.js';

const NONE = {
  key: '',
  nodes: /** @type {any[]} */ ([]),
  cursor: /** @type {string | null} */ (null),
  more: false,
};

/** Pages after the first (keyset, forward only), appended on demand and dropped when the query `key` changes.
 * @param {any} args the listCustomers arguments @param {string} key their serialised form @param {any} first page_info of the first page */
export function useMorePages(args, key, first) {
  const dispatch = useDispatch();
  const [extra, setExtra] = useState(NONE);
  const [paging, setPaging] = useState({ busy: false, failed: false });
  const mine = extra.key === key ? extra : NONE;
  const cursor = mine.key ? mine.cursor : (first?.end_cursor ?? null);
  const more = mine.key ? mine.more : Boolean(first?.has_next_page);
  const loadMore = async () => {
    setPaging({ busy: true, failed: false });
    try {
      const endpoint = /** @type {any} */ (customersApi.listCustomers);
      const page = await dispatch(
        endpoint.initiate(
          { ...args, count: false, after: cursor },
          { subscribe: false, forceRefetch: true },
        ),
      ).unwrap();
      setExtra({
        key,
        nodes: [...mine.nodes, ...page.nodes],
        cursor: page.page_info.end_cursor,
        more: page.page_info.has_next_page,
      });
      setPaging({ busy: false, failed: false });
    } catch {
      setPaging({ busy: false, failed: true });
    }
  };
  return { nodes: mine.nodes, more, paging, loadMore, reset: () => setExtra(NONE) };
}
