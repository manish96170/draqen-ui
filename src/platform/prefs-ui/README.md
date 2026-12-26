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
- Shortcuts section and rebinding UI (`shortcut_overrides`, conflict detection, reset, single-key toggle).
- Reduced customer version (sections limited by `memberType`) and the settings shell side nav (F26-U21 row, `ui/shell.md` 2.4).
- Real backend (F26-U27): flip `VITE_DRAQEN_PREFS_API`, replace the mock; reflect `Idempotency-Key` and `extensions.current` as the server settles them.
- Accent colour, pointer cursor and underline links controls (the keys are in the model; the CSS hooks are not).

## Slice 2 notes and gaps

- Accessibility, Behaviour, Translation and Layout load in separate chunks. High contrast reuses the Appearance setting.
- Motion changes the existing duration tokens; fixed-duration animations such as the skeleton shimmer do not yet follow the app preference. Strong focus changes the existing width token to 3 px, but the design's two-tone ring is not implemented. The contract and data model have no screen-reader-hints preference, so that setting is not offered.
- Behaviour and translation choices are stored only; their respective features have not consumed them yet. Translation targets use the enabled UI locale set, not workspace translation capabilities. Default home offers only Inbox and My issues until there is a picker for the required team, dashboard and saved-view IDs.
- Layout reset uses the actual sidebar store. Show hidden clears user overrides for sections present in the layout; it cannot reveal workspace-default hidden sections that have no user entry. Favorites management is not yet supported by the sidebar.
