// React bindings for the router: provider, hooks, <Link> and <Outlet>. Lazy with the boot chunk only.
import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react';

/** @typedef {ReturnType<typeof import('./router.js').createRouter>} Router */
const Ctx = createContext(/** @type {Router | null} */ (null));
const INTENT_MS = 150;
/** Default `Outlet` slots (the auth gate fills `forbidden` and friends); an `Outlet`'s own `slots` win. */
const SlotsCtx = createContext(/** @type {Record<string, import('react').ReactNode>} */ ({}));
export const OutletSlotsProvider = SlotsCtx.Provider;

/** @param {{ router: Router, children?: import('react').ReactNode }} props */
export const RouterProvider = ({ router, children }) =>
  createElement(Ctx.Provider, { value: router }, children);

/** @returns {Router} */
export function useRouter() {
  const router = useContext(Ctx);
  if (!router) throw new Error('router hooks must be used inside <RouterProvider>');
  return router;
}

/** @returns {import('./router.js').RouterState} current route state; re-renders on every committed navigation */
export function useRoute() {
  const router = useRouter();
  return useSyncExternalStore(router.subscribe, router.getState, router.getState);
}

/** @returns {Record<string, string>} */
export const useParams = () => useRoute().params;

/** @returns {Router['navigate']} */
export const useNavigate = () => useRouter().navigate;

/** @returns {Router['prefetch']} */
export const usePrefetch = () => useRouter().prefetch;

/** @returns {[URLSearchParams, (next: URLSearchParams | Record<string, string>, opts?: { replace?: boolean }) => void]} */
export function useSearchParams() {
  const router = useRouter();
  const { search, path, hash } = useRoute();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const set = useCallback(
    (
      /** @type {URLSearchParams | Record<string, string>} */ next,
      /** @type {{ replace?: boolean } | undefined} */ opts,
    ) => {
      const q = new URLSearchParams(next).toString();
      void router.navigate(path + (q ? `?${q}` : '') + hash, opts);
    },
    [router, path, hash],
  );
  return [params, set];
}

/** A click the browser should handle itself: modified, not the main button, aimed at another browsing context, or a download. @param {import('react').MouseEvent<HTMLAnchorElement>} e @param {string | undefined} target @param {unknown} download */
const isBrowserClick = (e, target, download) =>
  e.defaultPrevented ||
  e.button !== 0 ||
  e.metaKey ||
  e.ctrlKey ||
  e.shiftKey ||
  e.altKey ||
  (!!target && target !== '_self') ||
  (download !== undefined && download !== false && download !== null);

/** Hover intent (150 ms), focus and touchstart warm the target route. @param {string} to @param {boolean} enabled */
function useIntent(to, enabled) {
  const router = useRouter();
  const timer = useRef(/** @type {ReturnType<typeof setTimeout> | null} */ (null));
  const clear = () => void (timer.current && clearTimeout(timer.current));
  const warm = () => void (enabled && router.prefetch(to));
  // biome-ignore lint/correctness/useExhaustiveDependencies: clear only reads a ref; cleanup runs on unmount
  useEffect(() => clear, []);
  return {
    enter: () => {
      clear();
      timer.current = setTimeout(warm, INTENT_MS);
    },
    leave: clear,
    warm,
  };
}

/**
 * Anchor that navigates internally. Prefetches after a 150 ms hover intent, on focus and on touchstart.
 * Modified clicks, other buttons, `target` and `download` fall through to the browser.
 * @param {{ to: string, replace?: boolean, prefetch?: boolean } & Omit<import('react').ComponentProps<'a'>, 'href'>} props
 */
export function Link({ to, replace, prefetch = true, ...rest }) {
  const router = useRouter();
  const intent = useIntent(to, prefetch);
  /** @template {Function | undefined} F @param {F} user @param {() => void} own */
  const both = (user, own) => (/** @type {any} */ e) => {
    user?.(e);
    own();
  };
  return createElement('a', {
    ...rest,
    href: router.href(to),
    onClick(/** @type {import('react').MouseEvent<HTMLAnchorElement>} */ e) {
      rest.onClick?.(e);
      if (isBrowserClick(e, rest.target, rest.download)) return;
      e.preventDefault();
      void router.navigate(to, { replace });
    },
    onPointerEnter: both(rest.onPointerEnter, intent.enter),
    onPointerLeave: both(rest.onPointerLeave, intent.leave),
    onFocus: both(rest.onFocus, intent.warm),
    onTouchStart: both(rest.onTouchStart, intent.warm),
  });
}

/**
 * Renders the committed page. Other statuses render the matching slot (`notfound`, `forbidden`, `unauthenticated`, `no_workspace`, `chunk_failed`).
 * The previous page stays until the next chunk is loaded (or has failed), so there is no blank flash; `data-dq-pending` is set
 * after 300 ms of loading for a progress indicator.
 * @param {{ slots?: Partial<Record<'notfound' | 'forbidden' | 'unauthenticated' | 'no_workspace' | 'chunk_failed', import('react').ReactNode>>, children?: import('react').ReactNode }} props
 */
export function Outlet({ slots: own = {}, children }) {
  const { Page, status, pending, routeId, params } = useRoute();
  const slots = { ...useContext(SlotsCtx), ...own };
  const body =
    status === 'ok' && Page
      ? createElement(/** @type {any} */ (Page), {
          key: /** @type {any} */ (Page).viewKey ?? routeId,
          params,
        })
      : status === 'idle'
        ? (children ?? null)
        : (slots[/** @type {keyof typeof slots} */ (status)] ?? null);
  return createElement(
    'div',
    { 'data-dq-outlet': '', 'data-dq-status': status, 'data-dq-pending': pending ? '' : undefined },
    body,
  );
}
