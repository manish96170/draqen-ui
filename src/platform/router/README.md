# Router (F26-U04)

Own table-driven router, about 4 KB gzip for the core (no react-router, D-F26-3). Routes come from the feature registry (`src/features/*/feature.js`, generated index), nothing registers routes by hand.

| File         | What                                                                                                                                                                                           |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `match.js`   | `compileRoutes`, `matchPath` (static > `:param` > `*splat`, case-insensitive), `parseTo` (RULE-9: paths must start with a single `/`).                                                         |
| `history.js` | Memory history (max 100 entries) for embedded and fullscreen, browser history under `base-path` for standalone. Embedded never reads or writes `window.location`.                              |
| `guards.js`  | RULE-43 order: session, membership, allow-list and member type, atom, entitlement. Only the first two are auth errors. Unknown, not-allowed and staff-only routes answer `notfound` (no leak). |
| `chunks.js`  | Page chunk cache: one retry, a failure is forgotten so the next try reloads.                                                                                                                   |
| `router.js`  | `createRouter(options)`: `start`, `navigate`, `setHost`, `back`, `forward`, `prefetch`, `setRoutes`, `dispose`.                                                                                |
| `react.jsx`  | `RouterProvider`, `Outlet`, `Link`, `useRoute`, `useParams`, `useNavigate`, `usePrefetch`, `useSearchParams`.                                                                                  |

## Host bridge

- Host to Draqen: the `route` attribute or property (path plus query, relative to `base-path`). It navigates without an event; setting the current path again is a no-op (echo guard).
- Draqen to host: one `draqen:navigate` CustomEvent (`bubbles`, `composed`) per internal transition with `{ path, fullPath, replace, routeId, title }`. `fullPath` is `base-path` plus `path`.
- `el.navigate(path, { replace })` is internal navigation. `draqen:auth-error` is emitted for session and membership failures, `draqen:error` (`chunk_load_failed`, not fatal) when a page chunk cannot load.

## Behaviour

- The previous page stays until the next chunk is loaded (or has failed); `data-dq-pending` is set on the outlet after 300 ms.
- Routes normally remount their page when the route ID changes. A shared page component may opt in to retaining its instance across route IDs by defining a stable `viewKey` and returning the same component type from each route chunk; different component types still remount.
- A page chunk that cannot be loaded (after one retry) commits the location with `status: 'chunk_failed'` and no page, raises `draqen:error` (`chunk_load_failed`, not fatal) and emits `draqen:navigate` as usual; `navigate()` resolves `false`. `RouteOutlet` fills the `chunk_failed` slot with the route fallback (`ErrorFallback`, Reload only: a failed chunk stays failed until the page is loaded again). Navigating elsewhere, or `revalidate()`, loads the chunk again.
- `Link` prefetches after a 150 ms hover intent, on focus and on touchstart. Prefetch runs the route chunk and `prefetch.data`, skips routes the guard rejects, and never throws. A loaded route's `prefetch.chunks` are fetched when idle.
- Guard hints (`can`, `entitled`, `allowedRoutes`, session, membership) come from `guardContext()`; without it everything is allowed until the engine and `me` exist.

## Hardening notes

- The URL hash is part of the location: standalone start keeps it, `Link`, `navigate`, `useSearchParams` and the `route` property carry it, and `draqen:navigate` `path` includes it.
- A standalone pathname outside `base-path` starts at `/` and raises a non-fatal `draqen:error` (`outside_base_path`), once per outside pathname (reading the address bar again does not repeat it).
- A popped location whose chunk fails to load keeps the address bar as the user left it and shows the route fallback (see Behaviour).
- `base-path` is normalised to a leading slash and no trailing slash (`app/` becomes `/app`; `` and `/` mean none). A value that is not a plain path (`//x`, empty or dot segments, `?`, `#`, a backslash) is rejected: a console warning, and it counts as no base.
- `base-path` changes after boot are applied: new links and events use it and the address bar is rewritten.
- `Link` leaves modified clicks, other buttons, `target` and `download` to the browser. Prefetch is a no-op after `dispose()`.
- `/a//b` does not match `/a/b` (empty segments are rejected, not collapsed).

## Guards and the auth gate

`guardContext()` is provided by the app from the `session` slice (`guardContextOf` in `src/app/boot-services.js`); while the session boots everything passes and the gate shows no page. When the session changes the app calls `router.revalidate()`, which runs the guards again for the current location. `Outlet` takes default `slots` from `OutletSlotsProvider`; the auth gate fills `forbidden`, `unauthenticated` and `no_workspace` with the NoAccess screen.

## Not done yet

View Transitions and the cross-fade, scroll restoration per route, deep-link resolution (`fetchEntity`, `moved_to`), the NotFound and NoAccess screens (the outlet exposes `slots`), and the `ui.route` store slice. `mode` is read when the element boots; changing it later does not swap the history.
