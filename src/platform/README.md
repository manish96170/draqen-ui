Platform code (shell, store, sync engine, router, keymap, i18n, theme). Owner feature: F26. Public API: `index.js` barrel.

## Sync engine persistence (`sync/engine/`, F26-U10)

- Load it lazily: `loadSyncEngine()` from the barrel. Nothing static may import `sync/engine/`.
- `openDatabase(name, schema, options)` never rejects for quota, blocked or missing IndexedDB: it returns a memory-backed `Database` with `degraded` set (and calls `onDegraded`). A runtime quota error does the same (`db.on('degraded')`, RULE-23).
- **A memory-backed database starts empty and is not durable.** After a quota degrade the rows already in IndexedDB are no longer read. The sync layer must check `db.degraded` / `db.durable` (also `hydrate().degraded`) and must not treat an empty queue or empty drafts as "nothing to sync"; the UI must say that offline writes are not durable.
- Stores that hold unsynced user data are `protect`ed in their schema: the queue database (`mutations`, `blobs`: all stores) and `drafts` in the main database. An upgrade never drops or recreates them (it throws an `upgrade` error unless a migration handled the change), `resetOnFailure` is off for the queue database, and a reset of the main database keeps the `drafts` rows.
- `npm run schema:snapshot` regenerates `sync/schema.snapshot.json`; bump the version in `sync/schema-version.js` whenever a store or index changes (CI compares against the merge-base).
