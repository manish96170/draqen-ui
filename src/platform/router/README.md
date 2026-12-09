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

- The previous page stays until the next chunk is loaded; `data-dq-pending` is set on the outlet after 300 ms.
- `Link` prefetches after a 150 ms hover intent, on focus and on touchstart. Prefetch runs the route chunk and `prefetch.data`, skips routes the guard rejects, and never throws. A loaded route's `prefetch.chunks` are fetched when idle.
- Guard hints (`can`, `entitled`, `allowedRoutes`, session, membership) come from `guardContext()`; without it everything is allowed until the engine and `me` exist.

## Guards are not wired yet

`guardContext()` is not provided by the app until the auth gate lands, so every guard check passes and no route answers `unauthenticated`, `no_workspace` or `forbidden` in the running app. The guard logic and its order are implemented and unit-tested; do not rely on route guards for access control until the auth gate wires the session into `guardContext()`.

## Not done yet

View Transitions and the cross-fade, scroll restoration per route, deep-link resolution (`fetchEntity`, `moved_to`), the NotFound and NoAccess screens (the outlet exposes `slots`), and the `ui.route` store slice. `mode` is read when the element boots; changing it later does not swap the history.
