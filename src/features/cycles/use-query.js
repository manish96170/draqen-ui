// Hooks over generated endpoints. The shared `api` is the React-free createApi, so there are no generated hooks:
// subscribe with `initiate`, read the cache with the endpoint selector, and release the subscription on unmount.
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useDispatch, useSelector } from '@/platform';

/** @param {any} endpoint @param {any} arg @param {{ skip?: boolean }} [opts] */
export function useQuery(endpoint, arg, { skip = false } = {}) {
  const dispatch = useDispatch();
  const key = JSON.stringify(arg ?? null);
  const argRef = useRef(arg);
  argRef.current = arg;
  // biome-ignore lint/correctness/useExhaustiveDependencies: the argument is tracked by its serialised key
  useEffect(() => {
    if (skip) return undefined;
    const sub = dispatch(endpoint.initiate(argRef.current));
    return () => sub.unsubscribe();
  }, [dispatch, endpoint, key, skip]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: same key
  const select = useMemo(() => endpoint.select(argRef.current), [endpoint, key]);
  /** @type {any} */
  const state = useSelector((s) => (skip ? undefined : select(s)));
  const refetch = useCallback(async () => {
    const sub = dispatch(endpoint.initiate(argRef.current, { forceRefetch: true }));
    await sub;
    sub.unsubscribe();
  }, [dispatch, endpoint]);
  const settled = state?.status === 'fulfilled' || state?.status === 'rejected';
  return {
    data: state?.data,
    error: state?.error,
    loading: !skip && !settled && !state?.data,
    refetch,
  };
}

/** @param {any} endpoint @returns {(arg: any) => Promise<any>} resolves with the data, rejects with the draqen error */
export function useMutation(endpoint) {
  const dispatch = useDispatch();
  return useCallback(
    (/** @type {any} */ arg) => dispatch(endpoint.initiate(arg, { track: false })).unwrap(),
    [dispatch, endpoint],
  );
}
