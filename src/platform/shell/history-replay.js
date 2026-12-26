/** @typedef {{ state: ReturnType<import('./history-store.js').RouterLike['getState']>, at: number }} RecordedState */

/** @param {import('./history-store.js').RouterLike} router @param {import('./history-store.js').Kv | undefined} kv
 * @param {RecordedState[]} states @param {typeof import('./history-store.js').createHistoryStore} createHistoryStore */
export function replayHistory(router, kv, states, createHistoryStore) {
  let current = states[0];
  let replaying = true;
  let notify = () => {};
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
  const stop = store.start();
  const update = (/** @type {RecordedState} */ next) => ((current = next), notify());
  for (const state of states.slice(1)) update(state);
  replaying = false;
  return { store, update, stop };
}
