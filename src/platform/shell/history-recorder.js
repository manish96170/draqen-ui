/**
 * Subscribe before loading, replaying every state in order so early navigations are not lost.
 * @param {import('./history-store.js').RouterLike} router
 * @param {import('./history-store.js').Kv | undefined} kv
 * @param {(store: ReturnType<typeof import('./history-store.js').createHistoryStore> | null) => void} ready
 * @param {(retry: boolean) => Promise<typeof import('./history-store.js')>} [load]
 */
export function recordHistory(router, kv, ready, load = loadHistory) {
  let live = true;
  const capture = () => ({ state: router.getState(), at: Date.now() });
  /** @type {ReturnType<typeof capture>[] | null} */
  let states = [capture()];
  /** @type {ReturnType<typeof import('./history-replay.js').replayHistory> | null} */
  let active = null;
  const off = router.subscribe(() => {
    const current = capture();
    if (states) {
      states.push(current);
      if (states.length > 100) states.shift();
    } else active?.update(current);
  });
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  const start = (/** @type {boolean} */ retry) =>
    load(retry)
      .then(({ createHistoryStore, replayHistory }) => {
        if (!live || !states) return;
        active = replayHistory(router, kv, states, createHistoryStore);
        states = null;
        ready(active.store);
      })
      .catch(() => {
        if (!live) return;
        ready(null);
        if (!retry) timer = setTimeout(() => void start(true), 500);
      });
  void start(false);
  return () => {
    live = false;
    clearTimeout(timer);
    off();
    active?.stop();
  };
}

/** Retry uses a different module URL: browsers can cache a failed import. @param {boolean} retry */
function loadHistory(retry) {
  // @ts-expect-error Vite resolves the query to a separate chunk.
  return retry ? import('./history-store.js?retry') : import('./history-store.js');
}
