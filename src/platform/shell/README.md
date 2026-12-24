# Shell (F26-U21)

Frame of the app: top bar, sidebar (resolve and customise), navigation history, menus entry points and the customer layout.

## Navigation history (9.8.3)

- `history-store.js` keeps the session stack (max 100 of `{path, title, at}`) and the recently opened issues. `back()`, `forward()` and `goTo()` navigate with `replace: false` and add no entry. A newer navigation, or a newer step, cancels the step in flight; a refused step puts the position back.
- **Recents: 50 stored, 20 shown.** 9.8.1 describes the clock popover ("last 20 visited"), 9.8.3 sets the stored list (`kv.recents`, 50, for the command menu's empty input). The popover shows the first 20 of the 50.
- **Persistence:** only `{path, at}` goes to `kv`, never titles (an issue title can be confidential). Titles are in memory only, so a reloaded recent shows its path until the issue is visited again. `createDatabaseKv` (`kv-adapter.js`) stores exactly what it is given. Until the browser database exposes `kv` through the engine host (and the sign-out wipe covers it) the store is memory-only.
- A failing `kv` never breaks navigation. Writes are queued in order and wait for the saved list to load first.
- The history chunk loads right after the first render of the top bar (the back and forward buttons are part of the first paint), not on first clock use.

## Customer layout (9.8.4)

`layouts/CustomerLayout.jsx`: brand, tabs My tickets / New ticket / Knowledge base, help and profile menus, no sidebar, `slots.bottom` for the phone bottom bar (F26-U23). The command menu gets an allow-list (`customer-nav.js`): the three destinations, Log out, shortcut help and `ticket` / `kb` entity commands; contextual commands are dropped.

The routes of the three tabs (`/portal/tickets`, `/portal/new`, `/portal/kb`) are owned by the portal features (customer portal, knowledge base). No feature registers them yet, so each tab shows the kit "Page not found" screen until they do.
