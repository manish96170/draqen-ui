# Gap review report

Date: 2026-11-20. This report fills the gaps left by the first review (stages 5-8). Scope was set by you: re-run the partial reviewers on what they skipped (style first), and review `draqen-ui/docs/ADR.md` and `draqen-ui/src`. The other files in `draqen/docs/` were skipped on purpose. Nothing was edited. Every finding is open.

Three fresh reviewers ran. All three completed.

| Reviewer | Scope | Result |
|---|---|---|
| `egm-style` | 17 page specs it skipped, `design-system.md` 540-1240, F26 470-1212 | Complete for that scope. Read to the end of every file. |
| `egm-inventive-catalyst` | 11 page specs it skipped, F26 1055-1212, `design-system.md` 850-1240, mock `COMPONENTS.md`, mock `src/store`, `src/realtime`, `src/element`, `src/mock-api` | Complete for that scope. |
| `egm-codebase-details` (standard: implementation-readiness) | `draqen-ui/docs/ADR.md`, root config, all of `draqen-ui/src` (100 files), compared with F26, ADRs, design system | Partial against the design set (see limits). |

## Coverage and limits

- **Style:** read every file in its scope to the end. It did not repeat the earlier `Y-1` findings in `critic_report.md`.
- **Inventive catalyst:** did not read the rest of F26 or `design-system.md` (outside its ranges) or mock files outside the four folders, so F26 RULE-1 and RULE-25/26 were not checked for lock and channel naming.
- **Codebase reviewer:**
  - It read all root config and every file in `src/`: 4 stub `.js` files, 4 module READMEs, 5 of 66 feature READMEs opened (the rest share one template), 28 empty `.gitkeep` files not opened.
  - Against the design set it read F26 and ADR-003/012 in full, but `design-system.md` only lines 1-550 and 1040-1240, and `08-keyboard-shortcuts.md` only lines 1-90.
  - It read the copy of ADR-003 in `set/`, not the sibling path README.md points to.
  - It ran nothing. Every CI, size-limit, prettier and vitest verdict comes from reading files and needs confirming by running them.
  - Count correction: `src/` has 100 files, not 101.
- **Still unreviewed:** the rest of `draqen/docs/` (other ADRs, features other than F26, `11-data-model.md`, the performance-budget and browser-database docs), and mock source outside the four folders.
- Line numbers refer to files in `egm-review/set/` for design docs and to `<DRAQEN_ROOT>/draqen-ui` for repo files.

---

# Part 1: Style (gap fill)

## Major

**GS-M1. Change-log provenance sits inside normative text.** `design-system.md:778, 1145, 1148-1153, 1177, 1221, 1225, 1228`; `F26:556-557, 561, 570, 610, 614, 633, 722, 728, 733, 1013, 1021, 1064, 1147-1148, 1182-1183, 1187`. Text carries "Spike patch (Nov 19), S7 H14", "(was 55)", "(was 45)", "replace the earlier 55 MB / 30 MB figure", "a first prototype run threw an uncaught error here". Spike ids (S3, S5, S7, H2-H14) are never defined. Keep the current value in the spec; move "was X" and spike narrative to an appendix or ADR amendment.

**GS-M2. Superseded text kept as normative.** `F26:644-646, 662`; `admin-access.md:26`; `design-system.md:1061`. `F26:644` says "SUPERSEDED Nov 18" but keeps the old cadence (4/15/30 s, p95 < 5-6 s) and says the pseudo-code "remains valid for the frames and loops". Drop superseded numbers; keep only still-valid frames and loops.

**GS-M3. Run-on paragraphs bury requirements.** `design-system.md:778` (one bullet of about 400 words); `F26:610, 633, 1021`; `knowledge-docs.md:30`; `dashboards.md:13`; `reviews.md:28, 36, 58`; `admin-access.md:46, 50`; `admin-integrations.md:22`; `planning.md:36`; API lines `admin-automation.md:46`, `admin-workflow.md:28`, `issue-detail.md:78` list 20-40 endpoints in one sentence. Split into rules, evidence and open items; put endpoints in a table.

**GS-M4. The Realtime section is duplicated between two admin pages and contradicts itself.** `admin-teams.md:29-40` and `admin-workspace.md:40-51`: about 10 rows copied, differing only in "team" vs "workspace"; F26:694 and 8.6a state the same reason texts a third time. "Effective mode line" says the line is "Hidden when requested equals effective (then it shows `Effective: Hybrid`)". Banner strings (`admin-teams.md:35`, `admin-workspace.md:46`) hard-code "Your setting (Hybrid)" instead of a `{{mode}}` placeholder. One owner page and one table.

**GS-M5. Claims about unbuilt or unverified behaviour stated as fact.**
- `knowledge-docs.md:29`: "Switching modes is safe: the app hands over per document without losing edits", no evidence.
- `knowledge-docs.md:30`: "workable for small rooms" ("small" undefined; spec caps are 10 and 25); a bare "Proposal:" sits inside a table labelled "decided".
- `design-system.md:778`: "Verified ... Chromium, Firefox and WebKit" omits the caveat at `:1225` that real Safari and real IME on Firefox and Safari were not tested.
- `design-system.md:1152, 1156`: "real components land 1.5-2.5x higher, so the allocation stays" is a forecast, not a measurement.
- `design-system.md:1224` (D-ds-7): "contrast verified" with no pairs or ratios; critic D-1-40 shows the doc's own colours fail.
- `F26:901`: "`document.startViewTransition` is NOT available inside shadow trees for scoped transitions in all browsers" is garbled and unsourced.
- `F26:1037`: "browser autofill works inside open roots", no evidence.
- `design-system.md:1137`: "what you see is what ships" while the mock README says the default render is light DOM.

**GS-M6. Unsourced sizes and tradeoffs for rejected alternatives.** `design-system.md:1218` (D-ds-1: Radix "use `document.activeElement`/body portals"), `1220` (D-ds-3: dnd-kit "~12 KB, uses document listeners"), `1228` (D-ds-11: ECharts ~100 KB+, Recharts ~50 KB), `1229` (D-ds-12: elkjs ~600 KB). Only Dexie (29 KB) and the router figures were measured in S5. Link a measurement or mark as an estimate.

**GS-M7. Competitor references stand in for behaviour.** `views-search-home.md:19, 21, 25` ("Linear style", "as Linear"); `admin-integrations.md:21, 34, 36` ("Asks-style", "as Linear", "Linear-style headers"); `reviews.md:3`; `preferences.md:3`; `design-system.md:1223` ("Closest to Linear feel"), `1236` ("Linear-like feel"). State the behaviour; cite the source only as provenance.

**GS-M8. A decided statement sits beside an open question for the same item.** `issue-create.md:40` ("Never blocks creation") vs `:62` (open question 2, create with unresolved duplicate hint without confirmation). `design-system.md:660, 803` label `Mod+\` and `Mod+; I` "proposal" while D-ds-9 (`:1226`) says "Adopt as listed". One status per item.

**GS-M9. Inconsistent values.** Pseudo-locale padding `design-system.md:1008` (+40%) vs `F26:936` (+35% length); budget parser size `design-system.md:698` (about 2 KB) vs `:704` (2.8 KB).

## Nit

- Subjective wording: `design-system.md:555` "The workhorse", `:737` "jank-free" and "10k cards total fine", `:917` "feels slow", `:950` "friendlier tone", `:1238` "Retrofitting ... is expensive"; `reviews.md:54` "unobtrusive", `:57` "plain-language"; `admin-automation.md:40` "clear user-facing message"; `customers-support.md:34` "lightweight"; `responsive-pwa.md:9` "optimised"; `admin-teams.md:36` and `admin-workspace.md:47` "costs rise fast".
- Unquantified values: `issue-create.md:43` "every few seconds"; `customers-support.md:25` "within N seconds"; `:27` "Send & Resolve ... variants"; `admin-access.md:56`, `admin-teams.md:40` "within seconds"; `responsive-pwa.md:13` "size/age quota"; `reviews.md:58` "legal note"; `admin-data.md:31` "e.g. Plus 1 year"; `F26:646` "p95 < 5-6 s"; `F26:633` "tighten CI to a safety factor"; `F26:733` "<= 60 MB" beside a 120 MB ceiling; `F26:1148` "load < 80" (unit undefined).
- Three different first-load "target" values: `F26:1012` (core target 150), `F26:1021` (total 156, gate 160).
- `will-change`: `design-system.md:893` sets it statically on `.dq-peek`; `:1052` says only during animation.
- Hedged rule: `design-system.md:1108` "`button.css` is also accepted; pick one: `Component.css`".
- Garbled phrasing: `design-system.md:633` "reachable ... by `Mod+Z`"; `:933` "animated-dots-free 'Loading...' text"; `reviews.md:48` "spinner-free interstitial that resolves server-side"; headings "owner decision: best option for the product" (`design-system.md:1060, 1239`, `F26:673`) give authority, not a reason.
- Status footer sits mid-list in `planning.md:45-46`, `customers-support.md:43-46`, `admin-access.md:61-63`, so later additions may not have been reviewed.
- "(decided)" in nearly every heading and table header; keep the date only in the changelog.
- Bold used for emphasis: `admin-teams.md:29-40`, `admin-workspace.md:40-51`, `knowledge-docs.md:28-29` (ALL-CAPS "(DEFAULT)", "(OPTIONAL ...)"), `F26:732`.
- Jargon: "ISR-like" (`knowledge-docs.md:16`), "cascade guard" (`admin-automation.md:34`), "axe clean" (`reviews.md:74`, vs `design-system.md:1140` "zero serious/critical"), "Wave 0 spike S2" (`knowledge-docs.md:30`), "per earlier decision" (`views-search-home.md:31`, no pointer).
- Em dashes in UI copy strings (`F26:953`, `:992`). Style only.

---

# Part 2: Inventive Catalyst (gap fill): 9 new false compromises (5 Major, 4 Nit)

No earlier finding (B1-B11, A1-A17) is repeated. The reviewer read all files in its scope to the end.

### N1. [Major] The mock applies push payloads directly; the design says push only invalidates
Scope: mock `realtime/Bridge.jsx:29,36`, `server.js:10-13,34,17`, `transports.js:42-47`, `router.js:11,62-68`; design F26:1089 (U35 "`deltaSoon()` only, same apply pipeline"), F26:1068 (U14: 410 leads to re-bootstrap), F26:1089-1090 (close codes 4403/4503/4401).
- Push and poll events carry the full entity and are applied with `upsertOne`, last event wins. No per-entity version, no overlay or rebase against a pending edit, no gap detection.
- `server.js:10-13` caps the log at 200 and drops the oldest, so a client that fell behind loses events silently. The 410-to-re-bootstrap path does not exist. `seq = Date.now()*100 + n` makes ordering depend on a clock. `router.js:11` treats every socket close as a failure.
- A feature author copying `router.js`, as Zoom Out A2 suggests, would inherit this.
- Resolution (Intermediary): events carry only `{seq, entity, id, version}`; the engine pulls through the one delta pipeline; server-issued opaque cursor; a too-old cursor returns 410 and re-bootstraps while keeping the mutation queue.
- Liabilities: one extra round trip per hint (coalesce over ~50 ms); server must retain a change log for the cursor window; hint storms need backpressure.

### N2. [Major] "One connection per origin" fails on subscriptions, visibility, failover cursor and tenant privacy
Scope: mock `realtime/router.js:36-49, 43, 66`, `leader.js:2,9`, `transports.js:10,25-31`, `Bridge.jsx:22,30`; design F26:1074 (U20), 1090 (U36), 1088 (U34), 1056, 1134. Extends B2.
1. A follower's scopes are never subscribed (`reconcile()` returns early at `router.js:43`); a follower tab on team B gets no events if the leader never subscribed to team B.
2. Visibility is read per tab (`Bridge.jsx:22`) while cadence is the leader's (`transports.js:30`): a visible follower polls at 60 s because a background tab holds the lock.
3. Each tab builds its own `PollTransport` with `cursor: head()` at construction (`transports.js:10`); F26:1074 specifies "leader failover < 1 s" but not who owns the cursor.
4. Lock name `'draqen-rt-leader'`, relay `'draqen-rt-fanout'` and inbox scope `'ws'` are constants, not keyed by workspace or user; two users or workspaces in two tabs share a leader, and the relay carries full payloads to handlers keyed only by `channel|scope`. This conflicts with F26:1134 (user switch never exposes data; host cannot read engine data). Same-origin scripts can listen on any BroadcastChannel. RULE-1's lock naming was not read.
- Resolution (Segmentation + Intermediary): key lock, relay and cursor by the DB tenant key (workspace, user, generation) and drop mismatches; followers send subscribe messages and the leader subscribes to the union; use "any tab visible" for cadence; persist the cursor in IndexedDB; relay hints not payloads.
- Liabilities: handoff churn; union grows with tabs (cap it); BroadcastChannel is still readable by same-origin script, so F26:1134's "host cannot read" should be softened; a SharedWorker (B2) would remove the leader and relay logic.

### N3. [Major] Offline create versus a gapless, human-readable issue key
Scope: F26:1186 (D-F26-6), 1192 (D-F26-12), 1072 (U18); `admin-integrations.md:14, 27`; mock `mock-api/issues.js:54-66, 38-41, 69-76`, `outbox.js:9`.
- UUIDv7 gives identity but nothing says what the user sees as the key (`DQ-123`), which appears in links, branch names (`{key}-{slug}`), email tokens `[DQ-123]` and webhook payloads. The mock computes `num = max(number)+1` at create time (`issues.js:58`).
- The mock queues only `issue.update` offline; `create` and `remove` never check `session.offline`; outbox ops carry no idempotency key, so the "resend after crash" test (F26:1124) proves nothing.
- Resolution (Preliminary Action): lease a block of key numbers per device (for example 20); provisional label ("DQ-?") when exhausted; reconcile on ack; the client op id is deduped by the server.
- Liabilities: permanent gaps if a device is lost; lease-exhaustion and abuse limits; per-team server allocator; keys no longer strictly chronological. F17/F06 key allocation was not read.

### N4. [Major] The mock's optimistic-update model cannot support the F26 conflict rules
Scope: mock `store/thunks.js:20-30`, `useIssueActions.js:21`, `store/index.js:10-16`, `queryClient.js:13-18`, `useIssueQuery.js:14-21`, `query.worker.js:11`; F26:1071-1073 (U17-U19), 1141-1150.
- Optimistic apply is `upsertOne({...prev,...patch})`; failure restores `upsertOne(prev)`. A realtime event (N1) between the two calls is overwritten; there is no overlay to rebase.
- Undo issues a reverse update with no staleness check (the "stale-undo" case of F26:1073).
- Every issue change re-runs a full filter, sort and group; the list is held three times (Redux, `queryClient.local`, worker) and the worker's `remove` is O(n). The perf rows (F26:1141-1150) are not backed by the only integration that exists.
- Resolution (Inversion + Preliminary Action): make the overlay the primitive; local state is server rows plus ordered pending ops, derived, never written back; rollback deletes an op; undo is an inverse op validated against the current server version; mark the mock store non-normative for sync.
- Liabilities: overlay rebuilt per query (keep op list short); inverse ops need per-field versions; the mock needs rework before it can be the fixture "feature sessions build against" (F26:1206).

### N5. [Major] Archive and other "immediate" operations have no referential-safety path
Scope: `admin-fields.md:26, 29, 32`; `admin-workflow.md:20-21, 28`; `admin-sla.md:14, 16`; `admin-teams.md:26`; `admin-automation.md:40`.
- Archiving a field that a published gate (`required_fields`), rule or view references hides it from forms at once; the usage report is informational only. A gate requiring a hidden field cannot be satisfied. Status deletion has a `delete-plan` (`execute|cancel`); field archive, type change and SLA recalculation do not. SLA "recalculate open tickets" is a mass mutation with only a preview count.
- Resolution (Beforehand Cushioning): one shared change-plan contract (`.../plan` returns blockers and warnings; executes as an audited job, cancelable until started; blockers resolved, remapped or acknowledged); reuse the `delete-plan` shape.
- Liabilities: larger job and endpoint surface; one authoritative dependency index across fields, rules, gates, views, dashboards and webhooks; plans go stale, so each needs a version check.

### N6. [Nit] Per-team poll cost knobs cannot behave as the admin pages describe
Scope: `admin-teams.md:36, 38`; `admin-workspace.md:47, 49`; F26:1088 (U34); mock `transports.js:25-31`. The transport sends one batched request at the minimum interval across subscribed scopes (`transports.js:28`), so one team's 1 s setting makes the user poll every scope at 1 s and the "3600 / interval requests per user-hour" hint is wrong. Resolution: per-scope due times inside the one request (server or ETag layer returns only scopes whose interval elapsed), or cap team intervals to the workspace value. Liabilities: per-scope timers or `last_seen` per scope; the hint must show the per-user maximum.

### N7. [Nit] Poll failure is invisible to the user
Scope: mock `realtime/transports.js:48`, `router.js:77`, `Chip.jsx:5,15`; F26:1088, 1091 (U37); `COMPONENTS.md:94`. A failure only increments a counter; on 5xx or a flaky network the chip reads "Polling 60s" with no staleness state, though the mock has an unwired `RefreshIndicator` ("last updated"). Resolution (Blessing in Disguise): failures drive a visible "Updates delayed, last synced 2 min ago" state with retry; escalate chip tone after N failures. Liabilities: more states to test and translate; needs hysteresis on flaky networks.

### N8. [Nit] Permission and navigation changes have no version channel to the client
Scope: `admin-access.md:42, 56`; `admin-teams.md:40`; `admin-workspace.md:51`; F26:1080 (U26). Permission changes apply in seconds server-side, but the only version-header mechanism (`X-Realtime-Config-Version`) covers realtime config only; the UI keeps offering actions the server rejects with 403. Related to A11 with a different cause. Resolution: generalise to one `X-Config-Version` on every response and poll; a change refetches `me/permissions`, `me/navigation` and `me/realtime-config` together. Liabilities: refetch burst on any role edit (jitter).

### N9. [Nit] The update-required flow may reload the host page
Scope: F26:1173, 1174; design-system:884; mock `DraqenApp.jsx:47`. "Reload" is ambiguous in embedded mode: a page reload discards host state; re-importing cannot redefine `customElements.define('draqen-app')`. Resolution (Cheap Dispensables): a small stable loader shim owns the element class and swaps the inner app module via dynamic `import()`; embedded mode emits `draqen:update-required` for the host to decide. Liabilities: two React copies briefly; the shim becomes a permanent compatibility surface.

### Drift and contradiction items (no pattern needed)
- Chart size: `design-system.md:859` says d3 about 7 KB; the chunk map (1171) and D-ds-11 (1228) say 12 KB hand-copied or 21 KB as-is.
- Budget tables: F26:1055 (react 68, store+router 24, sync shell 17, shell 24, kit 28) vs `design-system.md:1148-1153` (66, 14, 10, 18, 35); both cite S5; worker 17 vs 45 KB.
- `design-system.md:1166` leaves "Board + DnD kit already in core?" open while D-ds-3 decides an own DnD engine; the mock Board uses HTML5 DnD.
- Hidden-tab cadence: U14 (F26:1068) and spec 4 (1123) say 30 s; U34 and U38 (1088, 1092) say 60 s; D-F26-13 (1193) still says "4 s visible".
- Fullscreen: `design-system.md:884` uses `position:fixed; z-index:var(--draqen-fullscreen-z)`; F26:1188 and U02 (1056) use "fixed overlay + Popover top layer"; the mock hard-codes `z-index:2000` (`DraqenApp.jsx:4,32`).
- FLIP recipe `design-system.md:904-911` reads `getBoundingClientRect()` and calls `animate()` in the same loop, against its own rule at 913 and 6.13.1 (1049).
- D-F26-5 (F26:1185, confirm dialog in standalone) vs C-3 (F26:1211, sign-out always wipes).
- New trigger for B3: F26:1157, 1173 and U10 (1064) allow wipe-and-rebootstrap on a `SCHEMA_VERSION` bump or server `schema_version` mismatch, which also destroys pending mutations; the mutation store should be exempt and have its own version and migration.
- Documents lock handshake (`knowledge-docs.md:28`) and reviews (`reviews.md:54` `review:{pr_id}`) need channels; admin-configurable channels are `issue`, `inbox`, `thread` (`admin-teams.md:37`) and mock `CHANNELS` (`policy.js:2`) has no doc or review channel; `PresenceBar` is BroadcastChannel only (`COMPONENTS.md:81`). Prefer one generic `entity:<type>:<id>` channel.
- Reviews: `reviews.md:6, 42` say code is read with each person's own token and never stored; `:68` shows provider rate limits; a browser-side cache keyed by commit or blob SHA, wiped on sign-out, could cover common cases (conditional-request behaviour differs by provider, verify). A possible refinement, not a proven gap.
- Mock dashboards compute the "hidden count" on the client (`store/widgetData.js:9-38`), so restricted rows exist on the client; mark as non-normative and check against `dashboards.md`.

No new false compromise found in `planning.md`, `admin-integrations.md`, `admin-automation.md`, `admin-workspace.md` (apart from the realtime duplication covered by A2 and N6), and `COMPONENTS.md`.

---

# Part 3: Codebase and ADR review (`draqen-ui`)

Standard: implementation-readiness. The reviewer ran nothing; every verdict needs confirming by running the commands.

## What exists versus what is only a stub

- **Real configuration:** `package.json`, `vite.config.js` (lib and standalone modes), `jsconfig.json`, `eslint.config.js` (file-size limits, cross-feature import ban, `document.body` ban), `vitest.config.js`, `playwright.config.js` (Chromium only), `.github/workflows/ci.yml`, `.github/CODEOWNERS` (66 feature rows plus platform rows), `size-limit.json`, `perf-budget.json` (see below).
- **Stubs:** `src/main.js` is `export {}` and does not define `<draqen-app>`; `src/platform/index.js` and `src/ui-kit/index.js` are `export {}`; `src/features/index.js` is a hand-written `export const features = []` that claims to be generated; `scripts/gen-feature-registry.mjs` and `scripts/check-i18n.mjs` only log "not implemented"; `index.html`, `dev/host-demo.html`, `dev/host-demo.js` are stub pages (neither sets the `api-url` attribute F26 9.2.1 requires); 66 feature folders contain only a README; 28 empty directories hold `.gitkeep`.
- **Absent F26 9.1 files:** all of `src/element/*` (12 files), `src/app/*` (7), `platform/types.js`, all of `platform/sync/*`, and all code under `store`, `router`, `keymap`, `i18n`, `theme`, `shell`, `prefs-ui`, `chrome`, `pwa`, `perf`, `telemetry`; tests, `testdata/`, `tools/mock-server/`; `scripts/build-shortcuts.mjs`, `schema-snapshot.mjs`, `check-size.mjs` (U01 also lists `size.mjs`, `check-lazy.mjs`); `e2e/fixtures/{host.html,mock.ts,dq.ts}`, `e2e/tests/{shell,sync,a11y}`; `public/manifest.webmanifest`.
- The directory skeleton matches F26 9.1 and design-system 7.1 naming. There is no code beyond it.

## Blocker

**C-B1. `README.md:3` says "Status: docs only, no code yet."** The repository has a Vite build, ESLint, CI, CODEOWNERS, 66 feature folders and an empty `src` tree. Replace with the real status: scaffold with stubs.

**C-B2. `npm run size` cannot pass today** (`package.json:26`, `size-limit.json`, `vite.config.js:25-33`). The size-limit tool auto-discovers `.size-limit.json`, `.size-limit.js` or a `package.json` key, not `size-limit.json`, and the script passes no `--config` (F26 9.1 says `size-limit.json`, U01 says `.size-limit.json`; confirm by running). `src/main.js` imports nothing, so `dist/chunks/core-*.js` and `dist/chunks/engine-*.js` (`size-limit.json:6, 19`) match nothing. CI stage `build` (`ci.yml:46`) and `CONTRIBUTING.md:8` step 3 depend on it.

## Major

- **C-M1. The first-load gate under-measures** (`size-limit.json:3-8`, `vite.config.js:29-32`). `manualChunks` sends only `node_modules` packages to `core`; F26 9.15 defines `core` as React plus router, store, http, shell, keymap, i18n, telemetry and first-paint CSS, which would land in a `boot-*` chunk (F26 9.2.4) not in the size-limit path. design-system 7.5 includes the sync worker in first load; the gate excludes it. "First load <= 180 KB gz" (`size-limit.json:3`, `CONTRIBUTING.md:18`, PR template :17) is under-measured.
- **C-M2. The engine budget is 45 kB** (`size-limit.json:21`) but `F26:1013` (9.15) says <= 17 KB (S5: stub 2.5 KB; was 45); F26 section 11 (`:1139`) still says 45 and design-system 7.5 allocates 10 KB to the sync shell. The glob `dist/chunks/engine-*.js` (`:19`) targets a main-thread chunk; a real `new Worker(new URL(...))` bundles separately (`worker.format`, `vite.config.js:15`) and would not land in `chunks/`.
- **C-M3. Warn and target thresholds are inconsistent.** `perf-budget.json:3-5` uses target 156, warn 160, fail 180; `ci.yml:36` says warn 160; F26 U01 (1055) says 165 soft warning and 160 target; 9.15 says target total 156. size-limit has one `limit` per entry, so warn and target in `perf-budget.json` are consumed by nothing (no script reads it; `check-size.mjs` is absent).
- **C-M4. Per-slice budgets are missing from `size-limit.json`.** U01 requires react 68, store+router 24, sync shell 17, shell 24, kit core JS 28, kit CSS 12, editor and charts entries; design-system 7.5 gives 66, 14, 10, 18, 35, CSS <= 12; F26 9.15 says `core` <= 170 incl. 15 KB CSS. The file has three entries: no per-component entries, no `core <= 170`, no CSS gate, no `pwa <= 8`, `command-menu <= 12`, `prefs <= 25`. design-system gives the `command` chunk 3 KB vs F26's 12. `cssCodeSplit: false` (`vite.config.js:19`) emits one CSS file, conflicting with F26 9.2.5 (CSS inlined as JS strings), and no size entry covers it.
- **C-M5. Decided runtime libraries are not declared** (`package.json:32-56`). No forbidden dependency is present (no Dexie, Tailwind, Radix/Ariakit, react-router, moment, lodash, axios). Missing: `idb`, `@floating-ui/dom`, `intl-messageformat` and the formatjs CLI, DOMPurify, `@draqen/query-engine`, Hono (mock server); and tooling the design names: stylelint, `eslint-plugin-jsdoc`, `fake-indexeddb`, `happy-dom`, an axe package, `vite-bundle-visualizer`. Fine for a stub, but nothing records them as "to add".
- **C-M6. The import guard has loopholes** (`eslint.config.js:26, 28-29`). `@/platform/*/**` and `@/ui-kit/*/**` match only paths below a subfolder, so `@/platform/store`, `@/ui-kit/primitives`, `@/ui-kit/components` pass; relative deep paths such as `../../platform/sync/x` are not blocked. F26 2.2 (`:36`) says the import path is `@draqen/platform`; the code uses `@/platform` (README, `CONTRIBUTING.md:15`, eslint, `jsconfig.json:14`, `vite.config.js:13`) and no `@draqen/platform` alias exists. F26 U36 and 8.6a require a rule forbidding `sync/realtime/*` imports outside `sync` and `chrome`; it is absent, and its vehicle `.eslintrc.realtime.cjs` (F26:1090) and U01's `.eslintrc.cjs` are stale (repo uses ESLint 9 flat config).
- **C-M7. Rules the design says are lint-enforced mostly are not.** `CONTRIBUTING.md:12` and U01 claim these; only the `document.body` rule (`eslint.config.js:54-57`) exists: no literal UI strings (`draqen/no-literal-ui-strings`), no window key listeners (RULE-5/36), no `localStorage`/`sessionStorage`/`indexedDB`/`fetch` in features, no `attachShadow({mode:'closed'})`, no `document.activeElement`/`getElementById`, no `dangerouslySetInnerHTML` outside `platform/sanitize`, `ime-safe-enter`, `no-eager-heavy-import`, `no-raw-html`, stylelint token and logical-property rules, `eslint-plugin-jsdoc`. The `document.body` selector misses `window.document.body`, `document['body']`, `document.querySelector('body')` and applies to e2e files too (`:62` does not exempt it). `check-i18n.mjs` and `gen-feature-registry.mjs` exit 0 as stubs, so `ci.yml:20` and PR template :14 show green with no check behind them.
- **C-M8. CI will not be green on an empty scaffold, or is green for the wrong reason.** `vitest run --coverage` (`package.json:23`) with zero test files exits non-zero by default (no `--passWithNoTests`); `playwright test` finds no specs under `e2e/tests` (`ci.yml:66`); `ladle` has no stories (`ci.yml:80`); `prettier --check .` likely fails on existing files (`.prettierrc.json` `printWidth: 100`; candidates `jsconfig.json:14-16, 19-29`, `size-limit.json:4-7`, `vite.config.js:30`, `eslint.config.js:25, 41, 62`); `vite.config.js:37` has `test: { projects: [...] }` inside a `defineConfig` imported from `vite`, which `tsc` with `checkJs`/`strict` likely flags, and Vitest ignores the block when `vitest.config.js` exists.
- **C-M9. Generated code is not excluded from lint.** eslint ignores (`:37`) omit `src/platform/api/generated/**` and `src/ui-kit/icons/generated` (`.prettierignore` lists the icons path); the generated SDK would break `max-lines` 150 and `max-lines-per-function` 40.
- **C-M10. The design documents contradict each other on choices the scaffold must make; the code makes none.**
  - Styling: F26 9.2.5, D-F26-10 "CSS Modules + tokens, no Tailwind runtime"; design-system:7, D-ds-13 "no CSS Modules, no Tailwind"; ADR-003:29 (not amended) "CSS Modules or Tailwind". The scaffold has no CSS config and `CONTRIBUTING.md` states no rule.
  - px vs rem: design-system:7, 78 never rem; 2.6, 6.9 rem tokens; `CONTRIBUTING.md:26` adopted rem; no stylelint rule.
  - `all: initial`: design-system:34, 337 use it; F26 9.2.5 says NOT used.
  - Fonts: design-system 1.5 `FontFace` API, no `<style>`; F26 9.2.5 and RULE-3 inject a ref-counted `<style data-draqen-fonts>`.
  - Storage: design-system 1.2 rule 5 allows `localStorage` under `draqen:<ws>:<user>:`; F26 2.2 contract 1 and RULE-1 forbid any `localStorage`; `CONTRIBUTING.md:17` and the PR template say "no host storage keys", looser than RULE-1.
  - Window listeners: design-system 1.2 rule 3 allows `resize`, `online`, `offline`, `visibilitychange`; F26 RULE-5 allows `online`, `offline`, `visibilitychange`, `pagehide`.
  - TypeScript: ADR-003 and `CONTRIBUTING.md:14` say none; F26 9.1 (`:748`) lists `mock.ts`, `dq.ts`, `*.spec.ts`; section 10 uses `.spec.js`; `e2e/fixtures/README.md:1` says `mock.ts`, `dq.ts`.
  - File placement: 9.1 puts `host-token.js` and `iframe-bridge.js` in `element/`, U03 puts them in `platform/host/`; 9.1 `shell/layouts/PhoneLayout.jsx` vs U23 `platform/responsive/`; U12 `adapters/core/*.js` vs flat 9.1; 9.1 `engine/{transport,sse,ws,poll}.js` vs U14, U34-U36, 8.6a `sync/realtime/`; 9.1 omits `sanitize`, `input`, `dnd`, `textscale`, `eslint-rules/`, `stylelint-rules/`, `packages/query-engine`, `spikes/`, all required by U42-U46 and 8.5.1.
  - Feature i18n layout: F26 9.1 (`:781`) and every feature README line 4 say `i18n/<lang>.json`; F26 9.7 (`:931`) says `i18n/<lang>/<ns>.json`.
  - First-load definition: F26 9.15 (`:1021`) "entry + core, excluding worker"; its own S5 sentence and design-system 7.5 include the worker.
- **C-M11. `src/features/preferences/` duplicates the platform** (README:3). F26 owns it with CODEOWNERS rows, but F26 9.10 and U22 put Preferences UI in `src/platform/prefs-ui/`.

## Nit

- `docs/ADR.md:3` lists only ADRs 003, 007, 009, 012. F26 relies on ADR-006 (token provider, RULE-7) and ADR-011 (push transport, 8.6a). It holds no decision text, for example "own primitives + Floating UI", "raw `idb`, no Dexie", "own router", and does not note ADR-003's "Proposed" status.
- `CONTRIBUTING.md:8` `npm run lint test` is not valid; should read `npm run lint && npm test`. `:24` points to `docs/design-system.md`, which lives in the docs repo, not this repo's `docs/`.
- `CONTRIBUTING.md:12-16` omits `complexity` 12 (`eslint.config.js:53`) and `max-params` 4; the `src/**/use*.js` 100-line override (`:60`) is overridden inside `src/ui-kit/**` by the 200-line rule (`:61`); design-system 7.3 says "hard 300", not encoded.
- `playwright.config.js:13` defines only the `chromium` project; F26 9.18 and U30 require chromium, firefox, webkit, mobile-chrome and tablet; the web server runs `npm run dev`, which sets `server.open` (`vite.config.js:14`) and opens a browser in CI; 9.18 expects `npm run mock`, which does not exist. Design-named scripts missing: `mock`, `schema:snapshot`, `new-feature`, `build-shortcuts`, `check:size`.
- `index.html:10` and `dev/host-demo.html:6` have no `api-url`, no build-id meta (RULE-47), no tokenProvider path; `main.js` is described as defining the element (`:1`) but does not.
- `CODEOWNERS:13-16`: `src/features/index.js` (generation owned by the F26 owner per 9.1 `:784`) falls under the `*` catch-all; `@draqen/<team>` handles are placeholders.
- `eslint.config.js:9-12`: `readdirSync('src/features')` is cwd-relative; globals combine `browser` and `node` for all `src` (`:41`), so `process` and `Buffer` go unflagged in browser code.
- `perf-budget.json` holds only first-load, INP and long-task; F26 section 11 has about a dozen budgets (boot, filter latency, command menu 50 ms, bootstrap, delta apply, hydrate, memory).

### Direct answers to the review questions
1. Layout vs F26 9.1: the skeleton matches; zero source files from 9.1 exist.
2. Budgets: 180 / 6 / 160 / 156 match F26 9.15 and design-system 7.5; the 45 kB engine limit matches only the stale F26 section 11 line; the gate measures the wrong artifacts (C-M1, C-M2) and `size-limit.json` is likely not discovered (C-B2).
3. Dependencies: consistent with the ADRs by exclusion; `idb`, Floating UI and the i18n runtime are not yet declared (C-M5).
4. Rules: enforced are the `document.body` ban and cross-feature imports; not enforced are no `localStorage`, open shadow root, `--dq-`/`--draqen-` token prefixes, window key listeners, raw HTML (C-M7). Shadow DOM rules do not apply yet because no code exists.
5. Design claims contradicted by code or config: README "no code yet" (C-B1); CONTRIBUTING and PR template "ESLint enforced" or "npm run check:i18n" for rules that are stubs or absent (C-M7); F26 U01 acceptance "ESLint rules active" and "size-limit gates" (C-B2, C-M7); F26 2.2 `@draqen/platform` import path (C-M6).

---

## Combined picture

- **Style:** the main defects are history and spike narrative in normative text, superseded numbers left in place, duplicated admin Realtime sections, and unverified claims stated as fact.
- **Catalyst:** the mock's realtime and optimistic-update code (N1, N2, N4) should not be the reference for sync, which weakens the Stage 5 suggestion to reuse `router.js` (A2). Offline-create keys (N3) and referential safety for immediate admin operations (N5) are real design gaps.
- **Code:** `draqen-ui` is a scaffold with real lint, CI and size config but no source code. Its README says "docs only", its size gate cannot pass as configured, its CI is likely red or green for the wrong reason, and the design documents contradict each other on choices the code must pick (styling, rem vs px, storage, TypeScript, file placement). The contradictions found in stages 6-7 are therefore blocking real scaffold decisions, not just doc hygiene.

No finding has been resolved. These findings are not folded into `critic_report.md`; this file stands alone.
