// Router state helpers: the initial state, idle scheduling and route titles.

/** @typedef {import('../features/defineFeature.js').RouteDef} RouteDef */

/** @type {import('./router.js').RouterState} */
export const START = {
  path: '/',
  search: '',
  routeId: null,
  params: {},
  status: 'idle',
  Page: null,
  pending: false,
  title: '',
};

/** Runs `fn` when the browser is idle (a timer where requestIdleCallback is missing). @param {() => void} fn */
export const idle = (fn) =>
  typeof requestIdleCallback === 'function' ? requestIdleCallback(fn) : setTimeout(fn, 200);

/** @param {RouteDef | undefined} route @param {Record<string, string>} params @param {((key: string) => string) | undefined} t */
export const titleOf = (route, params, t) => route?.title?.(params, t ?? ((k) => k)) ?? '';

/** A loaded route's own extra chunks (`prefetch.chunks`) are fetched when the browser is idle. @param {RouteDef | undefined} route */
export const warmChunks = (route) => {
  const chunks = route?.prefetch?.chunks;
  if (chunks) idle(() => chunks.forEach((c) => void Promise.resolve(c()).catch(() => {})));
};
