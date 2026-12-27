# Preferences UI (F26-U22, slice 1)

Data layer and page shell of `ui/preferences.md` (F26 9.10). Platform code: the route `/preferences/:section?` is registered
from `routes.js` (two routes: the router has no optional segment), not from a feature folder.

| File | What |
| --- | --- |
| `prefs-model.js` | Pure model of `GET/PATCH /v1/me/prefs` (`PrefsView`: values, effective, sources, locked, version). Shared by the in-memory adapter and the mock server. |
| `prefs-client.js` | `createPrefsClient(adapter)`: load, optimistic `set`, 400 ms coalescing, serialised saves with `expected_version`, 409 refetch and one retry, locked keys refused locally, rollback of only the edits a failed save carried. |
| `prefs-send.js`, `prefs-edits.js` | One save attempt with its retry; pending edits and the snapshot the UI reads. |
| `prefs-adapters.js` | `createMemoryPrefsAdapter` (server-like, tests and default) and `createHttpPrefsAdapter(http)` (thin over `platform/api/http.js`). |
| `prefs-layout-adapter.js` | Sidebar `shell_layout` through the client (the layout store's adapter). |
| `prefs-apply.js` | Applies theme, density, text size, language, time zone and number format at once; host attributes win until the user chose. |
| `prefs-start.js` | Lazy boot of the above once the session is ready; `VITE_DRAQEN_PREFS_API=true` switches to the real `/v1/me/prefs` adapter. |
| `page/` | Page shell (tabs, live "Saved" region, error toast with Try again), `AppearanceSection`, `PrefField` (locked state: disabled control, lock icon and reason text). |

## Known limits until F26-U27

- **Session-only storage.** Without `VITE_DRAQEN_PREFS_API=true` the memory adapter is used (`durable: false`): nothing survives a reload. No safe local store exists yet (localStorage is forbidden; the engine `kv` is not exposed to the page), so the page shows a "Demo mode" banner and announces "Saved (this session only)" instead of claiming a durable save. With the HTTP adapter (`durable: true`) it says "Saved".
- **Stored only, not applied live:** `date_format`, `time_format` (the i18n formats seam has no user override yet). Theme, high contrast, density, text size, language, time zone and number format apply at once. `first_weekday` is stored and not read by the date components yet.
- Languages offered are the ones with a shipped catalogue (today `en`); pseudo-locales appear in dev builds only.
- Idempotency: one key per logical save, reused when the same body is re-sent after an unknown outcome (network error, 5xx).

## Slice 1 done

Data layer, mock `/v1/me/prefs` route, sidebar customise persisted through the client, page shell, Appearance and regional.

## Later slices (not in this PR)

- Remaining sections: Notifications (hosted component, `GET/PATCH /v1/me/notification-prefs`) and Security and access (Profile via identity feature). Their tabs show "Coming soon".
- Shortcut bindings are applied from the lazy preferences service to the live keymap. Recording waits for a one-second pause after the last key so that both single keys and multi-step sequences can be entered.
- Real backend (F26-U27): flip `VITE_DRAQEN_PREFS_API`, replace the mock; reflect `Idempotency-Key` and `extensions.current` as the server settles them.
- Accent colour, pointer cursor and underline links controls (the keys are in the model; the CSS hooks are not).

## Slice 2 notes and gaps

- Accessibility, Behaviour, Translation and Layout load in separate chunks. High contrast reuses the Appearance setting.
- Reduce motion applies the duration tokens and stops the fixed-duration skeleton shimmer, indeterminate progress motion and button spinner. The loading button remains visible as a static indicator.
- Behaviour and translation choices are stored only; their respective features have not consumed them yet. CommentThread and ReplyComposer accept `submitKey`, but F05 must pass the effective preference. Translation targets use enabled UI locales as a provisional list, not the unavailable workspace-language and provider capability lists; an unknown saved code is retained as a disabled option, and the UI warns that workspace availability is unknown. Default home offers only Inbox and My issues until there is a picker for the required team, dashboard and saved-view IDs.
- Layout reset uses the actual sidebar store.

## Deferred

- Settings pages can declare a group; unclassified pages appear under Administration, and feature pages without a declared or route-guard atom are hidden. Feature-route wrapping remains deferred. Within each group, platform entries come first, then feature entries in registry feature-ID order and manifest declaration order; the spec's named-entry order is deferred until stable IDs for those pages are defined. The session has no administrable-team list and no team settings route, so Your teams is empty. There is no entitlement-to-plan-name or upgrade-route contract: locked entries remain focusable and explain that an upgrade is required, without inventing a plan name or a link.
- Client-side permission and entitlement filtering is for navigation convenience only. The server must enforce permissions and entitlements independently on every request.
- The product shows only built pages; the Notifications matrix is a hosted component owned by another feature that does not exist yet, so the Preferences Notifications tab shows “Coming soon” and the settings navigation omits Notifications. A feature can register a built settings page with id `notifications`; it then appears in Personal for customers with its required permission. Account, profile and other planned pages are likewise omitted until built.
- Lossless swap involving multiple default bindings: the F26 `shortcut_overrides.bindings` schema has only one string or null per action. It cannot replace one alternative while preserving the others; swaps involving either action with multiple current bindings are rejected with an explanation and leave all bindings intact. A schema capable of representing alternatives is needed.
- Forcing a browser-reserved key: `08-keyboard-shortcuts.md` requires an explicit confirmation and persisted `userForcedReserved` flag, but F26's preferences schema provides no such flag. Until that contract exists, new reserved bindings and imports are rejected, not silently forced. Tab/Escape remain available in every scope; unmodified global Enter/Space and menu-navigation keys remain available for controls and menus.
- Keyboard recovery for staff: Tab to the sidebar user menu, open **Preferences**, select **Shortcuts**, and choose **Reset all shortcuts**. This does not depend on either the command-menu or help shortcut; customers do not have shortcut preferences in the reduced menu.
- Shortcut groups render natural-height rows rather than the fixed-height virtualizer, so wrapped controls remain reachable at narrow widths and zoom. Browser performance for very large catalogues has not been profiled; a variable-height virtualizer can be reconsidered if needed.
- Screen-reader hints: F26 9.10 describes extra `aria-description` verbosity, but its `PrefsValues` schema, the user preferences data model and the API contract specify no storage key. No control is offered until the contract defines one.
- Strong focus: the theme seam exposes width and colour, not a two-tone halo. Kit controls use incompatible focus treatments: `VirtualList.css` uses an inset shadow inside paint containment, while `SortableList.css` uses shadows for lifted and drop states. A universal halo would be clipped or overwrite state cues; a kit-wide, contrast-tested inset/outset seam is needed before offering the option. Existing stored `focus_ring` values are not altered.
- Managing favorites and showing all hidden items: the sidebar has no favorites-management UI, and the layout store alone cannot reveal workspace-default hidden sections without user entries. Neither control is offered.
