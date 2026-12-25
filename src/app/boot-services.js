// Boot services: the router (history, host bridge events) and the lazy i18n runtime. Kept apart from
// boot.jsx so each stays small; neither imports React.
import { devFeatureLoaders, features } from '@/features/index.generated.js';
import { createBrowserHistory, createMemoryHistory } from '@/platform/router/history.js';
import { createRouter } from '@/platform/router/router.js';
import { createHttp } from '@/platform/api/http.js';
import { injectReducer } from '@/platform/features/inject.js';
import { createStore } from '@/platform/store/create-store.js';
import { PREFS_ROUTES } from '@/platform/prefs-ui/routes.js';

export { features };

/** @param {HTMLElement} el @param {string} name @param {unknown} detail */
export const emit = (el, name, detail) =>
  el.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true, detail }));

/** The page language when it names one, else the browser's list; the runtime negotiates it. */
const requestedLocales = () => [
  document.documentElement.lang,
  ...(globalThis.navigator?.languages ?? []),
];

/**
 * One store per app element. The http transport is the default fetch one until a mock or the real API
 * contract is wired; a 401 that survives the refresh goes to the host as `draqen:auth-error`.
 * Reducers of the registered features are mounted under the keys they own.
 * @param {HTMLElement} rootEl @param {import('@/features/auth/gate/session-service.js').SessionService} auth
 */
export function createAppStore(rootEl, auth) {
  const http = createHttp({
    getToken: auth.getToken,
    onAuthError: (e) => {
      emit(rootEl, 'draqen:auth-error', { code: e.code });
      auth.expire();
    },
  });
  const store = createStore({ http });
  auth.bind(store);
  for (const f of features)
    for (const [key, reducer] of Object.entries(f.reducers))
      injectReducer(store, key, reducer, f.id);
  return store;
}

/**
 * Embedded and fullscreen keep an in-memory history (the host owns the address bar); standalone uses the
 * browser history under `base-path`. Events go out from the app root and cross the shadow boundary.
 * `guardContext` feeds the route guards from the session slice.
 * @param {HTMLElement} rootEl @param {{ mode: string, route?: string | null, basePath?: string | null }} props
 * @param {(all: typeof features) => void} [onFeatures] called when dev features have been added
 * @param {() => import('@/platform/router/guards.js').GuardContext} [guardContext]
 */
export function createAppRouter(rootEl, props, onFeatures, guardContext) {
  const basePath = props.basePath ?? '';
  const history =
    props.mode === 'standalone'
      ? createBrowserHistory(basePath, globalThis, {
          onOutsideBase: (pathname) =>
            emit(rootEl, 'draqen:error', {
              code: 'outside_base_path',
              fatal: false,
              message: `${pathname} is outside base-path`,
            }),
        })
      : createMemoryHistory('/');
  const router = createRouter({
    routes: [...features.flatMap((f) => f.routes), ...PREFS_ROUTES],
    history,
    basePath,
    guardContext,
    emit: (detail) => emit(rootEl, 'draqen:navigate', detail),
    onAuthError: (e) => emit(rootEl, 'draqen:auth-error', e),
    onError: ({ code, routeId, error }) =>
      emit(rootEl, 'draqen:error', {
        code,
        routeId,
        fatal: false,
        message: error instanceof Error ? error.message : String(error),
      }),
  });
  void router.start(props.route ?? undefined);
  // Dev-only features (the example feature) arrive after the first render and re-resolve the location.
  if (devFeatureLoaders.length) {
    void Promise.all(devFeatureLoaders.map((load) => load())).then((mods) => {
      const all = [...features, ...mods.map((m) => m.default)];
      router.setRoutes([...all.flatMap((f) => f.routes), ...PREFS_ROUTES]);
      onFeatures?.(all);
    });
  }
  return router;
}

/**
 * Loads the i18n chunk, negotiates the locale and loads the boot namespaces (i18n-keys.md section 9).
 * Resolves null when disposal happened meanwhile. Registers its cleanups on `onDispose`.
 * @param {HTMLElement} rootEl @param {(fn: () => void) => void} onDispose @param {() => boolean} isDisposed
 */
export async function startI18n(rootEl, onDispose, isDisposed) {
  const [
    { createI18n },
    { createGlobLoader },
    { negotiateLocale },
    { bindRoot },
    { BOOT_NAMESPACES },
  ] = await Promise.all([
    import('@/platform/i18n/runtime.js'),
    import('@/platform/i18n/loader.js'),
    import('@/platform/i18n/locale-map.js'),
    import('@/platform/i18n/rtl.js'),
    import('@/platform/i18n/features.js'),
  ]);
  if (isDisposed()) return null;
  const locale = negotiateLocale(requestedLocales());
  const i18n = createI18n({ locale, loaders: createGlobLoader() });
  onDispose(() => i18n.dispose());
  await i18n.load([...BOOT_NAMESPACES]);
  if (isDisposed()) return null;
  onDispose(bindRoot(i18n, rootEl));
  return i18n;
}

/**
 * Guard hints from the session slice. While it boots everything passes (the gate shows no page yet).
 * @param {{ getState(): any }} store @returns {() => import('@/platform/router/guards.js').GuardContext}
 */
export const guardContextOf = (store) => () => {
  const s = store.getState().session;
  if (s.status === 'booting') return {};
  return {
    authenticated: s.status !== 'signed_out' && s.status !== 'blocked_auth',
    member: s.status !== 'no_access',
    memberType: s.memberType,
    can: (/** @type {string} */ atom) => s.permissions.includes(atom),
    entitled: (/** @type {string} */ key) => s.entitlements.includes(key),
  };
};

/**
 * A changed session re-runs the guards for the current location. @param {{ getState(): any, subscribe(fn: () => void): () => void }} store
 * @param {{ revalidate(): unknown }} router @returns {() => void} unsubscribe
 */
export function revalidateOnSession(store, router) {
  let last = store.getState().session;
  return store.subscribe(() => {
    const now = store.getState().session;
    if (now === last) return;
    last = now;
    void router.revalidate();
  });
}
