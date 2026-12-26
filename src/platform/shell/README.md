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

## Responsive layouts (F26-U23, 9.11)

- **Container, not window.** `.dq-app-mount` is the CSS container `dq-app` (`@container dq-app (...)` in `shell.css`; docs forbid `container-type` on `.dq-root` and the layer root, so the app container is the sibling that holds the app). `BreakpointProvider` (in `Providers`) observes `.dq-root` with one `ResizeObserver` and sets `data-bp`; `useBreakpoint()` reads it. Phone < 640, tablet 640 to 1023, desktop >= 1024; the CSS literals (range syntax, `width < 640px`, so a fractional width falls in exactly one band) and `bpOf` are kept in step by hand and `breakpoint-css.test.js` checks them.
- **Desktop** docked sidebar. **Tablet** sidebar as a 52 px rail showing the initial of each label (the text stays in the DOM for the accessible name); the top bar button expands it as an overlay, a tap outside or Escape closes it. **Phone** no sidebar in the grid: a bottom bar (`responsive/BottomTabs.jsx`, a `nav` of links, not a tablist) in the grid's `bottom` row, and the sidebar inside a start-side kit `Drawer` (modal: inert background, scroll lock, Esc, focus restore). The drawer opens from the Menu tab, the top bar button and an edge swipe (`use-edge-swipe.js`, touch only, 20 px zone, mirrored in RTL, yields to sideways scrollers).
- **No `position: fixed` for the bar.** Component CSS cannot position (check-css.test.js), so the bar lives in the shell grid and the `bottom` row pads for `env(safe-area-inset-bottom)`; the top bar and sides pad for the other insets.
- Staff tab destinations come from the nav registry (`responsive/staff-tabs.js`, matching nav item id, route id or feature id) and fall back to `/inbox`, `/my-issues`, `/new`, which show the Not found screen until a feature registers them. Search opens the command menu (`command/open-signal.js`). Customer layout: `CustomerBottom` fills `slots.bottom` (a host-provided slot still wins).
- The phone chunks (`PhoneLayout`, `CustomerBottom`, `BottomTabs`) are lazy; `Skeletons.jsx` holds the page and frame skeletons.
- Deferred: Playwright iPad/tablet project, filters in `BottomSheet` (feature concern), card lists, peek full-screen.

### Review notes for U23

- **Edge swipe is not covered by a jsdom test of the whole layout:** jsdom has no `PointerEvent` and no layout, so `use-edge-swipe.test.jsx` drives the hook with synthetic pointer events carrying `pointerType: 'touch'`. A real touch swipe is not run in CI; the visible button and Menu tab are the tested routes (WCAG 2.5.1, 2.5.7).
- **Boot budget:** 31.59 kB gz before BOOT-split, 28.95 kB after; the limit remains 32 kB. The HTTP request implementation loads on the first request; the synchronous store holds a lazy client. The history implementation loads after the shell mounts: `history-recorder.js` subscribes immediately and replays early states with their original timestamps. The controls already load lazily. Both new chunks count in the first-load budget because startup can request them.
- **CSS:** the build shares identical plain/layered light CSS and expands repeated priority markers synchronously. The resulting shadow, layered and plain strings are unchanged; style installation and Shadow DOM ordering are unchanged.
- **Other candidates:** the router starts before the first render; key chords register and validate at boot; sidebar layout and resolution determine the first visible nav, including saved layouts. They stay synchronous. Theme binding needs branding suppression on first paint, while unused branding validation was already tree-shaken out of boot. Splitting these would change startup or first paint.
- **Review fixes:** history buffers up to 100 states, retries after 500 ms with a distinct module graph, and leaves an inert reserved slot on failure. A failed HTTP module load is a structured `chunk_load_failed` error requiring Reload; a same-URL browser import may be cached as failed. The chord hint itself is lazy and its chunk counts toward first load; the keymap remains eager, though a very slow hint chunk can delay the hint.
