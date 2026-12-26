// Store factory (F26 9.3, ADR-012): one store per <draqen-app>, no module-level singleton. Feature
// reducers are mounted with `store.injectReducer(key, reducer)`; the http client rides in thunk `extra`.
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { api } from '../api/rtk-base.js';
import { createLazyHttp } from '../api/index.js';
import { entitiesReducer } from './entities.js';
import { sessionReducer } from './session.js';

/**
 * @param {{ http?: import('../api/http.js').Http, preloadedState?: Record<string, unknown> }} [options]
 */
export function createStore({ http = createLazyHttp(), preloadedState } = {}) {
  /** @type {Record<string, import('@reduxjs/toolkit').Reducer>} */
  const reducers = {
    session: sessionReducer,
    entities: /** @type {any} */ (entitiesReducer),
    [api.reducerPath]: api.reducer,
  };
  const store = configureStore({
    reducer: combineReducers(reducers),
    preloadedState: /** @type {any} */ (preloadedState),
    middleware: /** @type {any} */ (
      (/** @type {any} */ getDefault) =>
        getDefault({
          thunk: { extraArgument: { http } },
          immutableCheck: false,
          serializableCheck: false,
        }).concat(api.middleware)
    ),
  });
  let disposed = false;
  return {
    ...store,
    http,
    /** Drops this store's RTK Query cache and timers; the shared `api` object keeps no per-store state. */
    dispose() {
      if (disposed) return;
      disposed = true;
      store.dispatch(api.util.resetApiState());
    },
    /** @param {string} key @param {Function} reducer */
    injectReducer(key, reducer) {
      if (key in reducers) throw new Error(`state key "${key}" is already mounted`);
      reducers[key] = /** @type {import('@reduxjs/toolkit').Reducer} */ (reducer);
      store.replaceReducer(combineReducers(reducers));
    },
  };
}

/** @typedef {ReturnType<typeof createStore>} DraqenStore */
