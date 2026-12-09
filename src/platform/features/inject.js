// injectReducer: mounts a feature reducer on the platform store, only under keys the feature owns.
import { ownsKey, statePrefix } from './naming.js';

const injected = new WeakMap();

/**
 * Mounts a feature reducer on the platform store (`store.injectReducer(key, reducer)`).
 * @param {{ injectReducer: (key: string, reducer: Function) => void }} store
 * @param {string} key @param {Function} reducer @param {string} featureId owner
 */
export function injectReducer(store, key, reducer, featureId) {
  if (!ownsKey(featureId, key)) {
    throw new Error(
      `feature "${featureId}" cannot own state key "${key}": it must start with "${statePrefix(featureId)}"`,
    );
  }
  const done = injected.get(store) ?? injected.set(store, new Map()).get(store);
  if (done.has(key)) {
    if (done.get(key) === reducer) return;
    throw new Error(`state key "${key}" is already mounted with a different reducer`);
  }
  store.injectReducer(key, reducer);
  done.set(key, reducer);
}
