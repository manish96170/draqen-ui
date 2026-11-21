# Stage 5: Initial Zoom Out report

Target: `egm-review/ui_review_target.md` (index of the UI design set). Reading copy: `egm-review/set/` (a copy of the originals under `<DRAQEN_ROOT>`, made because reviewers cannot read outside the project directory). Reviewers: `egm-zoom-out`, `egm-inventive-catalyst`. Each ran in a fresh session.

## Coverage and limits

- **Zoom out:** read every linked file. Reuse checks used glob and reads of a few mock files only (no `grep` available), so claims that the mock lacks something are from folder listings, not exhaustive searches. Not in the set and not checked: `15-performance-budget.md`, `browser-database.md`, `i18n-keys.md`, F07, F17, F29, `DECISIONS-FDOCS.md`. ADR-006/007/009 were not opened.
- **Inventive catalyst: partial.** It did not read these page specs: `planning`, `knowledge-docs`, `reviews`, `admin-access`, `admin-automation`, `admin-fields`, `admin-integrations`, `admin-sla`, `admin-teams`, `admin-workflow`, `admin-workspace`. It did not read F26 after line 1059, `design-system.md` after line 855, mock `COMPONENTS.md`, or the mock `src`. Mock claims come from the mock README and audit file.
- Line numbers refer to files in `egm-review/set/`.
- A first attempt returned no findings because both reviewers were denied access to the parent directory. Only the second run is reported here.

---

# Part A: Zoom Out (Skeptical Architect)

Context sufficiency passes: the objective is clear (ADR-012:3-6, design-system:5), a Linear-class UI that feels instant and embeds as `<draqen-app>`. The problems are altitude and scope.

### A1. [Blocker] F26 is a 47-unit program, and "launch scope" cuts almost nothing
Scope: F26:6-19, 1049-1101 (U01-U47), 725 (section 8.8).
One document owns the custom element and host bridge, the full sync engine, the shell, preferences UI and command menu, keymap, theming, i18n runtime, PWA and push, telemetry and perf HUD, three backend endpoints, a mock server, a benchmark harness and a Playwright suite. Only custom sidebar links, CRDT sync and presence UI are deferred (F26:19).
Speculative scope to cut or defer:
- Partial-scope policy for 1M-issue workspaces (8.8): mobile caps, T1-T5 tiers, a 100k ceiling and `complete_since` coverage logic, designed before any customer has that data.
- The iframe `postMessage` bridge (9.2.9). ADR-003:23 calls iframe a "deployment option".
- Standalone mode with PWA, service worker, Web Push, install prompt and iOS instructions (9.12, U24). ADR-003:36 justifies standalone only for dev and on-prem (L5).
- Camera and voice-to-text (responsive-pwa:10).
Suggestion: split F26 into element/shell/theme/i18n/keymap, the sync engine, and later modes. Define a launch slice (embedded mode, modest local scope, poll-only realtime). Mark the rest "later".

### A2. [Major] Realtime is built for push, which default deployments will not have
Scope: F26:129, 160, 416, 644-695, 1088-1095, 1193; ADR-012:16, 55-68; admin-teams:29-40; admin-workspace:40-51.
ADR-012:64 ships `features.push` off, so every channel polls every 5 s. The spec still builds, for launch: a `RealtimeTransport` interface and `TransportRouter` with per-scope modes, a circuit breaker (15-240 s half-open backoff), a requested-vs-effective mode resolver with reason codes, a status chip with five tooltip variants, two admin pages (slider, number input, cost hint, "Test connection", infra-off banner), and WebSocket ticket handling.
Reuse: `draqen-mock-ui/src/realtime/` already has `router.js` (breaker, one push connection, one batched poll), `transports.js`, `policy.js`, `leader.js`, `server.js`. F26-U34 to U38 respecify this; `router.js:7-90` is a working reference.
Suggestion: ship poll-only (ETag/204, visibility-aware) behind the transport interface. Add push, the breaker and the chip when a deployment enables push. Put the duplicated Realtime admin section in one place.

### A3. [Major] Stale or contradictory realtime text sits next to the superseding text
Scope: F26:416, 644, 660-666, 1068, 1123; ADR-012:16 vs 55-67; issue-list:50; inbox:26; customers-support:34; reviews:54.
- Cadence is stated as 4/15/30 s (F26:416, 660-666, U14 at 1068, ADR-012:16) and as 1-60 s with a 5 s default (8.6a and ADR amendments). F26:1123 still tests the superseded key `rt.mode=poll`.
- F26:644 keeps a "SUPERSEDED" block and says it "remains valid for the frames and loops".
- Page specs pre-date the sync engine: issue-list:50 (refetch on focus), inbox:26 and customers-support:34 (SSE invalidation), reviews:54 (a `review:{pr_id}` push channel; F26:129 and 647 allow only `inbox`, `issue:<id>`, `thread:`).
Suggestion: rewrite superseded sections instead of layering amendments. Page specs should say "via the sync store".

### A4. [Major] Altitude drops: code, SQL and file-level detail in design docs
Scope: design-system:56-69, 306-344, 417-424, 500-509, 546-551, 902-911, 1156; F26:491-506, 509-531 (`BuildNavigation` pseudocode), 535-543 (SQL upsert), 573-608 (adapter literal), 738-783 (every repo file, including `gc-orphans.js`, `.eslintrc.realtime.cjs`).
These are implementation sketches that will rot and that already disagree with each other (A6). Keep contracts (the 2.2 API, `contract/shell.yaml`, the entity adapter shape, the RULE list). Move the rest to code, spike reports or catalog docs.

### A5. [Major] Premature optimisation specified ahead of measurement
Scope: design-system:455-458 (prefix-sum `Float64Array`, DOM node pool, velocity-scaled overscan up to 24), 744 (Timeline canvas above ~2k bars), 754 (Graph canvas above 400 nodes with spatial grid), 863 (Chart canvas above 5k marks, LTTB); F26:565-567 (Picker scoring in the worker above 5k items).
Spikes S5 and S7 measured the engine and a 10k list, not these. Each added path doubles test and accessibility surface (the Timeline canvas path still needs a DOM data list, design-system:744). Specify the SVG/DOM path and the budget; add optimised paths when a trace fails.

### A6. [Major] Multiple sources of truth that contradict each other
| Topic | Source A | Source B |
|---|---|---|
| Fonts | design-system:33, 72: `FontFace` API only, no `<style>` injection | F26:846, RULE-3 (433): injects `<style data-draqen-fonts>` into `document.head` |
| `:host` reset | design-system:34, 337: `all: initial` | F26:846: `all: initial` is NOT used |
| CSS strategy | design-system:1230 (D-ds-13): no CSS Modules | F26:846, 1190: CSS Modules + tokens |
| Density | design-system:245-247: rows 32/40 | F26:924: rows 28/36 |
| Worker budget | F26:1013: <=17 KB | F26:1139: <=45 KB |
| Local storage | design-system:37: namespaced `localStorage` allowed | F26:92, 431: never reads or writes it |
| User custom themes | design-system:1235 (D-ds-18): no free-form user colours in v1 | design-system:357; F26:326, 922: user `custom_theme` JSON |
| Dialog | design-system:597: native `<dialog>` | design-system:1072: gated on spike U46; mock audit:37, 115 and the mock use Floating UI |
| Board card move | design-system:734; mock `Board/index.jsx:25`: `Alt+Left/Right` | 08:132, 279: removed in favour of `[` `]` |
Section numbering collides: design-system has two sections numbered 6.9 (lines 1002, 1060). Pick one owner per rule (design system for tokens, fonts, CSS; F26 applies them) and replace restatements with links.

### A7. [Major] Heavy unverified material kept as prose instead of data
Scope: 08-keyboard-shortcuts:7, 267-284, 297-345, 93; design-system:89; F26:904.
The Linear binding legend marks many rows "M" (from memory, verify). The ~45-row browser-conflicts table is mostly "unverified" and restates the mock's `RESERVED` list (`src/keymap/shortcuts.js`, tested; 08:295, 350). Bindings are meant to live in `shortcuts.json` yet the doc carries full tables by hand. Generate the tables from `shortcuts.json` and `RESERVED`, and verify each flagged key once. `Mod+\` (D-ds-9, design-system:1226) is proposed but absent from the 08 table.

### A8. [Major] The design system respecifies parts and omits layers the mock proved necessary
Scope: design-system sections 4-5 (~36 components); `COMPONENTS.md` (142 components); mock README:63; design-system:1101, 444.
- Own pointer-events DnD engine mandated, HTML5 DnD rejected (design-system:444); the mock Board uses HTML5 DnD (`Board/index.jsx:8, 36-40`). The mock has no `primitives/dnd`, no `primitives/virtual`, no LayerManager; only `_core/layers.jsx`, `_core/announce.js` and a `VirtualList` kit component.
- Mock-built layers missing from the design system: `SettingRow`, `PrefRow`, `SourceBadge`, `DraftPublishBar`, `EntitlementLock`, `PermissionGate`, `SyncStatus`, `FilterChips`, `MatrixTable`, and six page templates (ListPage, DetailPage, SettingsPage, MatrixEditorPage, WizardPage, DashboardPage). Every admin spec repeats "effective value plus source (X1)", draft/publish and impact preview in prose (admin:23-25, admin-teams:19, admin-fields:9, admin-workflow:20).
- reviews.md:3 requires "5.37 code diff viewer"; only 5.36 exists. The mock has `DiffViewer` and `DiffToolbar`.
Suggestion: re-baseline the component spec on the mock; spec the settings-page and draft/publish pattern once and slim the nine admin specs to their differences.

### A9. [Major] "Own it" is justified by the 180 KB first-load budget even for lazy chunks
Scope: design-system:13, 444, 698, 744-757, 859, 1218-1230 (D-ds-1, 3, 11, 12); F26:629.
First-load budget justifies a custom router and `idb` (S5 measured 107.8 KB). It does not justify own chart primitives (D-ds-11), graph layout (D-ds-12), natural-language date parser (5.27), text query-editor parser (5.19), diff engine, DnD (Ladle and dnd-kit are already named), or a Positioner over Floating UI. These cost team time and bugs, not first-load bytes. Per Zoom-Out standard section 4, prefer maintained libraries unless a spike shows a Shadow DOM or budget failure.

### A10. [Major] Client duplicates server concerns as a "degraded mode" that may become permanent
Scope: F26:134, 156-160 (R-F26-1 to R-F26-5), 1171, 633-639.
F26:134 admits F17 does not provide `scope_id`, `schema_version`, profile, tiers or manifest; the client computes them and derives `complete_*` flags until F17-U31 lands. Five more units are requested from other teams (R-F26-1..5, F17-U32/U35/U40/U41). Client tiering and coverage logic is the stop-gap that tends to stay. Sequence F17's manifest first, or cut client scope logic to "everything the server returns".

### A11. [Major] Data flow has more copies and layers than needed
Scope: ADR-012:15; F26:864-883 (9.3), 8.2, 421, 442.
Server data passes through the worker columnar store, IndexedDB segments plus overlay, a windowed Redux entity copy (600-3000 rows), RTK Query for non-synced endpoints, an overflow cache, `query_cache`, `issue_details` and `kv`. Redux holds a materialised copy only to feed per-row subscriptions. Three payloads load before first render: `me`, `me/permissions`, `me/navigation` (RULE-10), plus `me/prefs` and `me/realtime-config`.
Suggestion: evaluate `useSyncExternalStore` subscriptions straight to the engine, Redux for UI state only. Fold navigation, permissions and realtime config into `GET /v1/me` with an ETag. `/me/navigation`'s "client never re-derives" rule (F26:421) conflicts with client `useCan` hints.

### A12. [Major] Theming and embed surface is wider than launch needs
Scope: design-system 2.3, 3.1-3.3, 3.2:367-381, 1.5:76-77, 6.12; F26:321-359.
Four theme layers; `theme="host"` with a MutationObserver (`theme-observe`); ten `--draqen-*` host inputs (including `neutral-tint`, `radius-scale`, `max-width`, `header-offset`); two font-source modes; OKLCH ramp builder; ~120 contrast pairs x 3 modes x 2 densities; high-contrast and forced-colors; three focus-ring styles; 30+ user preference columns (`pointer_cursor`, `emoji_conversion`, `open_links_same_tab`). Keep accessibility modes. `neutral-tint`, `radius-scale`, `theme-observe`, `font-source` and long-tail preferences are cheap to add later. Reduce the host surface to accent, density, color-scheme and font family.

### A13. [Major] Fallback chains multiply the test surface
Scope: F26 RULE-27 (459), D-F26-7 (1187), section 13 (1170); design-system 1.4 (53).
Worker, then inline engine, then `sync.engine=server_only`, then memory-only; each needs tests (U11, U20, quota spec). Inline mode is justified only by CSP-blocked workers and <=5k-row workspaces. Keep worker plus the server-only kill switch; add inline mode only if a real host CSP blocks workers. Same for the `<style>` fallback below Safari 16.4 (D-ds-20 already says that browser is not VRT-tested).

### A14. [Major] ADRs carry measurements and amendments instead of decisions
Scope: ADR-003:3, 38-57; ADR-012:3, 38-71.
ADR-003 is "Proposed" but cited as binding, with four amendments, some reversing its own text (Radix/Ariakit, `--draqen-*` tokens). ADR-012 is "Accepted by direction", item 7 is superseded by two amendments, and S7 measurements fill much of the file. Fold amendments into the decision text, set statuses to Accepted, move measurements to spike reports, keep a dated change log.

### A15. [Major] The pages inventory is stale and incomplete against the specs
Scope: 13-ui-pages-inventory:1, 28-34; admin:30; shell:47, 57; knowledge-docs:16; F26:694, 1046.
- Title still reads "skeleton, filled as questions are answered". A prose sentence at line 28 splits the table; rows 29-34 sit outside it.
- Inventory marks `shell`, `issue-list`, `issue-create`, `issue-detail` "draft v0.1" while their headers say "reviewed".
- No spec or inventory row: `admin-notifications` (promised at admin.md:30), Billing and Plan/usage, instance console (08:118-120 gives shortcuts), customer-portal pages (My tickets, New ticket; shell.md:47, issue-create section 7), onboarding checklist (shell.md:57; mock has `pages/onboarding`), status screens (403, 404, maintenance), public KB site (knowledge-docs:16), TV and share-link pages (`/tv/<token>`, `/s/<token>`; dashboards.md:13-14), Preferences > Sync diagnostics (F26:694).
- Mock pages with no spec: `portal-kb`, `admin-branding`, `admin-blueprints`, `admin-retention`, `admin-customers`.
Regenerate the inventory from the mock's `pages/inventory.js` and the docs; link each row to a spec or mark "no spec".

### A16. [Nit] Mock-only scaffolding mixed into product evidence
Mock README:27-50. Review hub, docs/diagram viewer, persona DevToolbar and smoke suites are not product scope. F26-U29 (mock server), U30 (Playwright), U40 (benchmark harness) risk duplicating them. Reuse the mock's harness pieces.

### A17. [Nit] Process load per feature
design-system section 8 (21-item checklist), 6.7 (WCAG 2.2 AA checklist), 7.3 (file and function length rules); F26 section 11 (13 integration specs). Scope the checklist to kit components and shared platform; let feature pages inherit through templates.

### Zoom Out summary and priority order
The root problem is clear; the bar for simplicity is missed by scope. The mock already implements the realtime router, worker query engine, `<draqen-app>` element, a 142-component kit, six templates and a sanitiser. Rebase the design on it and cut its divergences (HTML5 DnD vs custom engine, Floating UI vs native `<dialog>`, the removed `Alt+Left/Right`).
1. Cut and sequence F26: A1, A2, A10, A13.
2. Remove contradictions and duplicates: A3, A6, A14.
3. Rebase the component spec on the mock and template pattern: A8, A9.
4. Strip code-level detail: A4.

---

# Part B: Inventive Catalyst (false compromises)

Verdict: 11 false compromises (6 Major, 5 Nit). Partial read (see Coverage).

### B1. [Major] Poll-only default: no sub-second updates, cheap push not explored
Scope: ADR-012:16, 62-67; F26:129, 416, 688, 694; customers-support:34, 43.
Latency vs cost is treated as binary. Default deployments show "Polling 5s permanently" (F26:694), ~6 s propagation. Sub-second needs push (~$6.6/mo hybrid, ~$210/mo all-SSE, ADR-012:16). F26:129 defines a long-poll `wait` up to 20 s on `/v1/events/poll`, but `PollTransport` (F26:688) ignores it. Presence and collision heartbeats expire after 30 s, so collision warnings are stale by design.
Resolution: use the long-poll `wait` for open issue, inbox and thread channels; add a cached "head pointer" endpoint (`last_sync_id` + ETag) as an Intermediary (Cheap Dispensables + Preliminary Action); piggyback presence for the open ticket on the batched poll.
Liabilities: long-poll on Lambda bills duration (200 users x 20 s may approach SSE cost; measure; F27 6.7 is "unverified"); gateway timeout tuning; head-pointer cache invalidation can lag writes; piggybacked presence couples payloads.

### B2. [Major] One engine per tab with leader election, instead of one per origin
Scope: F26 RULE-4, RULE-25, RULE-26 (434, 457-458), 8.7 (722); ADR-012:47, 44.
Web Lock leader, BroadcastChannel followers and a memory-only follower replica; each tab holds its own copy (28.5 MB at 100k issues, ADR-012:44, times tabs), plus two `<draqen-app>` instances (RULE-4). Follower mutation forwarding was never prototyped (ADR-012:47, F26:457). RULE-26 concedes "chattier" standalone tabs.
Resolution: run the engine once per origin in a SharedWorker; tabs become thin RPC clients; keep the leader model as fallback. Verify mobile and embedded support, including storage partitioning in third-party contexts.
Liabilities: harder debugging and opaque lifecycle; one crash takes down every tab; one worker serialises work; two code paths unless the fallback is dropped.

### B3. [Major] Durability of unsynced work handled by warning, not mitigation
Scope: ADR-012:18-19; F26 RULE-23, RULE-24, 9.2.2, 8.7 (455-456, 817, 721, 560, 610).
- Quota exhaustion: queue goes memory-only, UI "warns", offline writes are lost on reload.
- Sign-out always wipes (RULE-24), destroying pending mutations. `el.signOut({wipe=true})` (F26:817) implies a `wipe=false` form that RULE-24 forbids: contradictory.
- Embedded mode: `navigator.storage.persist()` requested only in standalone (F26:721); Safari may evict script-writable storage after ~7 days (verify).
- Queued blobs sit outside the entity cap but inside quota thresholds (F26:560).
Resolution: keep `mutations` and `blobs` in a small separate database with reserved headroom that the eviction ladder (RULE-22/23) never touches. On sign-out or membership removal, flush first; if impossible, block with an "N unsynced changes" prompt or park as a server-side draft. With no durable queue, fail fast (`offline="off"` behaviour).
Liabilities: blocking sign-out is awkward for host-initiated sign-out; server parking needs endpoints, a size cap and security review; reserved quota is a permanent cost; fail-fast reduces the offline promise on locked-down browsers.

### B4. [Major] Engine crash fallback not sized for the data
Scope: F26 RULE-27 (459), 9.13 (999); ADR-012:42.
After three worker crashes the engine goes inline with "no error". S7 measured inline as safe only to ~5k issues (10-20 long tasks, max 191 ms on 4x throttle, ADR-012:42). Resolution: size-aware ladder: restart up to three times, then shrink local scope to T1-T2 (<=5k rows) inline, then server-only; show a non-blocking "reduced mode" banner. `EngineBoundary` already names server-only; wire it to the size test.
Liabilities: re-bootstrap and partial lists (`partial:true`); more states to test.

### B5. [Major] Text scaling vs host-proofing stated as either/or
Scope: design-system:7, 78, 216, 1.2.2; F26:846; ADR-003:30; mock audit:52, 103.
design-system:7 says px never rem; :78 says never rem/em for layout (hosts set `html{font-size:62.5%}`); :216 says tokens are "defined in rem" (6.9). The mock audit rates px to rem as the strongest accessibility finding and converted 14 sizes to `--dq-f8..f32`. Separately 1.2.2 says `:host{all:initial}` while F26:846 says it is NOT used.
Resolution: `:host{all:initial}` resets font-size to `medium` (user browser default, ignoring the host's percentage). Define `.dq-root` font-size from it and make tokens `em` relative to `.dq-root`. Pick one reset policy and fix F26.
Liabilities: `em` compounds on nested components (declare tokens on `.dq-root` only); fixed-height virtual rows (`--dq-row-h`) stay px and clip at large text scale, so the row-height token must scale with `--dq-font-scale`.

### B6. [Major] Guest and TV dashboards trade rollups for live evaluation
Scope: dashboards.md:13-14, 17.
TV token and share links run as an unauthenticated guest with "no rollups (live evaluation)" to avoid leaking internal aggregates. The <1.5 s at 1M issues budget depends on rollups (line 17), so security costs performance, and live queries on an unauthenticated endpoint are a load and abuse vector (only a per-widget timeout and cache TTL are mentioned).
Resolution: maintain a second rollup series from `customer_shared` data only in the same recompute jobs; add a shared per-token result cache with short TTL.
Liabilities: ~2x rollup storage and job time for the guest slice; a new invariant (guest rollups never include internal rows) needing a conformance test; TV data can lag.

### B7. [Nit] Linear bindings kept where the browser acts first
Scope: 08-keyboard-shortcuts:5, 300-343, 100. Rows rated High conflict (for example `Mod+Shift+O` on Windows/Linux, `Mod+Shift+M`, `Mod+Shift+A`) are kept because Linear ships them; on those platforms the key is dead, so the zero-relearning goal fails there. Resolution: per-platform and per-display-mode binding arrays in `shortcuts.json` (Linear key where unreserved, `Mod+;` or `G`/`O` elsewhere; standalone PWA windows enable more originals). Liabilities: help and docs diverge per platform; `Mod+;` is layout-dependent and unverified.

### B8. [Nit] Mock rejects native `<dialog>` and view transitions on grounds the spec already resolves
Scope: mock audit:115-116, 49, 37; README:12, 103-105; design-system:411; F26:901. The mock declines `<dialog>` because top layer would sit above Floating UI portals; the spec fixes that with the "nearest layer root" rule (design-system:411), to be verified by F26-U46. The mock renders light DOM by default (`?shadow=1` optional), so Shadow DOM claims have thin evidence. The audit lists `scoped-component-transitions` while F26:901 treats view transitions as document-scope. Resolution: run U46 in the mock's shadow mode; treat scoped view transitions as progressive enhancement over the FLIP fallback. Liabilities: scoped transitions have Limited availability; the `closedby` fallback script is mandatory on Safari (audit:37).

### B9. [Nit] Rich-text and structured conflicts: silent overwrite or modal, nothing between
Scope: ADR-012:17; F26 RULE-31 (465), 19. Scalars use last-writer-wins with an "Overwrote Maria's change" toast; deletions win; rich text and structured config jump to a blocking 3-way dialog. F26:19 delegates CRDT to F12 documents, so issue description, acceptance criteria and resolution notes have no auto-merge. Resolution: auto-merge non-overlapping rich-text changes (ProseMirror step rebase or diff3), dialog only for real overlaps; persist the overwrite toast as a visible activity entry. Liabilities: rebase must track the ADR-007 schema; bad merges can look valid; needs property tests.

### B10. [Nit] Focus trap lost in iframe mode
Scope: ADR-003:49, 55; F26 9.2.9 (860). A modal in iframe mode "inerts only the frame document", so Tab reaches host controls; the workaround keeps editor modals in the shadow root, the less isolated mode. Resolution: `modal-open`/`modal-close` messages on the postMessage bridge; a host loader shim sets `inert` on host siblings and enlarges the iframe. `inert` is accessibility, not a security boundary. Liabilities: needs host cooperation; viewport-enlarged iframe may disturb host layout.

### B11. [Nit] Local and server sort parity approximate by design
Scope: F26 RULE-21 (453), 8.5.6 (639, 629). Local string sorts use `Intl.Collator`, "approximate" when merged with server pages, so rows may reorder as pages arrive; the filter side has a Go-generated fold table, sort does not. Resolution: server-supplied fixed collation key per row (`title_sort`) compared bytewise like `sort_key`, or a generated sort table. Liabilities: ~20-40 B per row; collation version pinned per release.

### Drift items outside the lens (reported by the inventive reviewer)
- Density and type: F26:924 (rows 28/36 px; fonts 12.5/13.5/15) vs design-system 2.8 (rows 32/40; fonts 13/14 x font scale).
- Hidden-tab poll interval: ADR-012:55 says 60 s; superseded item 7 (16) and F26:416 say 30 s.
- Font injection: F26:846 vs design-system 1.5:72.
- First-load size: mock README:23 says 154.9 KB, audit:121 says 160.8 KB; ADR-003:40 justifies own primitives by "150 KB" while the budget is 180 KB (F26:1021). Consider re-checking the Radix/Ariakit fallback at 180 KB.
- Mock keeps data in `localStorage` via `usePersistentState` (README:114); F26:92 and design-system 1.2.5 forbid it.
- Bootstrap tiers: F26:134-135 says the server provides no tiers or manifest, then describes server tiers as normative (dependency F17-U31).

### Where no false compromise was detected
Shadow DOM scope (ADR-003: not a security boundary, iframe option); persistence layout (segments plus per-row overlay, measured); push as an optimisation (effective vs requested mode, ADR-012:62-67); library and token conflicts (tabulated and resolved, design-system 9-15); query semantics shared through the F07 conformance suite (F26:629).
