/**
 * Subscribe before loading, replaying every state in order so early navigations are not lost.
 * @param {import('./history-store.js').RouterLike} router
 * @param {import('./history-store.js').Kv | undefined} kv
 * @param {(store: ReturnType<typeof import('./history-store.js').createHistoryStore>) => void} ready
 * @param {() => Promise<typeof import('./history-store.js')>} [load]
 */
export function recordHistory(router, kv, ready, load = () => import('./history-store.js')) {
  let live = true;
  const capture = () => ({ state: router.getState(), at: Date.now() });
  /** @type {ReturnType<typeof capture>[] | null} */
  let states = [capture()];
  let current = states[0];
  let replaying = true;
  let notify = () => {};
  const off = router.subscribe(() => {
    current = capture();
    if (states) states.push(current);
    else notify();
  });
  let stop = () => {};
  load()
    .then(({ createHistoryStore }) => {
      if (!live || !states) return;
      const replay = {
        getState: () => current.state,
        navigate: router.navigate,
        subscribe: (/** @type {() => void} */ fn) => ((notify = fn), () => undefined),
      };
      const store = createHistoryStore({
        router: replay,
        kv,
        now: () => (replaying ? current.at : Date.now()),
      });
      current = states[0];
      stop = store.start();
      for (const next of states.slice(1)) (current = next), notify();
      states = null;
      replaying = false;
      ready(store);
    })
    .catch(() => {
      states = null;
      off();
    });
  return () => {
    live = false;
    off();
    stop();
  };
}
