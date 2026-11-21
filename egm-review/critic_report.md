# Stage 7: Critic Review report (round 1)

Target: `egm-review/ui_review_target.md` (index of the UI design set). FeatureRange = full file. Design files read from `egm-review/set/` (copy of originals under `<DRAQEN_ROOT>`). Line numbers refer to files in `set/` unless noted.

Reviewers (each a fresh session, direct dispatch):
- `egm-design` with `feature-spec-standard`: **completed**, read the full linked set, mock docs and 9 mock source files.
- `egm-structural` with `feature-spec-standard`: **completed**, read the full linked set, mock docs, `inventory.js` and `shortcuts.js`.
- `egm-style`: **completed but partial**. It did NOT read: 17 of 23 page specs (issue-detail, issue-create, views-search-home, planning, customers-support, dashboards, knowledge-docs, reviews, preferences, responsive-pwa, admin-access, admin-automation, admin-data, admin-integrations, admin-teams, admin-workflow, admin-workspace), `design-system.md` after line 545, F26 after line 477, or the mock. Style findings are limited to what it read.

Finding ids: `D-1-n` (design), `S-1-n` (structural), `Y-1-n` (style). Round 1 only. This round is not clean (Blockers and Majors present), so no convergence is claimed. Nothing has been resolved or edited; findings are unsettled.

Not in the set, so claims depending on them could not be checked by any reviewer: `15-performance-budget.md`, `browser-database.md`, `11-data-model.md`, `12-api-conventions.md`, `16-editions-and-plans.md`, `i18n-keys.md`, `permissions.md`, `catalogs/*`, features F05-F29 (other than F26), `_CONVENTIONS-v2.md`, spike reports, ADRs 004-011, 013, 014 (present in `set/docs/adr/` but not linked, not read).

---

## Blockers

**D-1-1. No alternatives evaluated for the local-first sync architecture.** `adr/012-ui-sync-engine.md` (whole; L3, 6-10, 16); F26 section 14.
The largest investment (about 47 work units: own IndexedDB, query engine, conflict handling, multi-tab leader) is "Accepted by direction" ("very smooth like Linear"; "Draqen copies and improves this"). Not evaluated: adopting an existing sync layer (Replicache/Zero, ElectricSQL, PowerSync, Automerge/Yjs-style); a server-driven list design with HTTP caching and no local engine, compared on cost, latency and complexity at realistic workspace sizes. The set never states typical or median issue count; the engine is sized for 50k-100k. D-F26-1..13 compare only sub-choices (idb vs Dexie, router, transport). The Alternatives Rule fails a spec with a single path.
Fix: add "Alternatives considered" to ADR-012 with concrete trade-offs (build cost, bundle bytes, server cost, offline correctness, security model).

**D-1-5. px vs rem. `design-system.md` L7, 78 vs L216, 1067; mock `tokens/density.css`.**
L7: sizes are px, never rem. L78: hosts often set `html{font-size:62.5%}`, so the UI never uses rem/em. L216 and L1067 (6.9) make all text and control-height tokens rem. Inside a shadow root `rem` resolves against the host root, so on the scenario L78 warns about every text token shrinks to ~62%. The mock already converted to rem (`--dq-control-h:1.75rem`). Also reported as Blocker 2 in the Stage 6 report.
Fix: one rule. Update 1.5, 2.6, 6.9 and F26-U43. (Stage 5 inventive finding B5 proposed `:host{all:initial}` + em anchored on `.dq-root`.)

**D-1-31. Page specs do not follow the data contract.** F26 L91-96 vs `issue-list.md` L49-50, 56; `inbox.md` L25, 31; `planning.md` L41-42; `views-search-home.md` L15; `customers-support.md` L34, 40.
F26 says features read data only through `useEntity*` hooks, never `fetch`, and each feature declares entities, indexes, mutations and server fallbacks. No `ui/*.md` page has such a declaration. Several pages prescribe REST and SSE invalidation/refetch for entities that F26 syncs (Notification, projects, cycles). Only `reviews.md` sections 2 and 4 describe a sync-store path. The default 5 s poll contradicts the "SSE invalidation" wording.
Fix: add a "Data access" section per page (entities, indexes, mutations, server fallback) and align to the hook API.

**S-1-B1. The pages inventory is structurally broken and cannot support a "pages without specs" check.** `13-ui-pages-inventory.md` L1, 28-34 and whole file.
- L28 is prose ending the table; rows 29-34 (Content/KB, SLA, Responsive, Reviews x3) render as raw pipe text.
- Specs with no inventory row: `ui/admin.md`, `ui/admin-fields.md`, the Realtime pages (`admin-workspace.md:40`, `admin-teams.md:29`), Security policy and Plan and usage (`admin-workspace.md:6`), Access tools and Organisations > Sharing (`admin-access.md:6`, 49).
- Pages named in specs with no spec or row: `admin-notifications` (`admin.md:30` "to design next"; `inbox.md:17` needs it), Billing, Labels/Priority names/Resolutions/Versions/Role fields (`admin.md:14`), customer portal pages (`shell.md:47`, `issue-create.md:51`), TV and share pages (`dashboards.md:13-14`), `/r/...` (`reviews.md:48`), onboarding and 403 (`shell.md:57`).
- Mock `src/pages/inventory.js` claims to be "every page route from docs/13" with ~100 entries vs ~26 inventory rows (includes `admin-security-levels`, `admin-labels-components-versions`, `admin-api-usage`, `reports`, `admin-statuses`, `admin-calendars`, `admin-escalations`, `support-canned/macros/csat`, `onboarding`, `portal-*`, 8 `instance-*` pages).
- Title L1 still says "skeleton, filled as questions are answered".

**S-1-B2. The feature-spec standard's mandatory sections are missing in the primary documents.** F26, ADR-003, ADR-012, `design-system.md`, the target index.
No Problem Statement or business motivation (F26 section 1 L6-19 is a feature summary; target index L9-21 is scope only). No dedicated Risks and Mitigations section (failure modes are scattered in RULE-23/27 and the section 13 rollout). Alternatives: F26 has option lists in section 14 (L1179-1193) and design-system has D-ds rows; ADR-003 has none (iframe, light DOM, slot appear only in amendments L23, L47); ADR-012 has none for the architecture. `design-system.md:444` rejects react-beautiful-dnd as "unmaintained" with no link (the standard requires linked sources for maintainer claims).

(The design critic counted "Blockers (4)" in its summary but listed three; D-1-3 below, the missing set-level problem statement, overlaps S-1-B2.)

---

## Major: decisions and architecture

**D-1-2a. ADR-003 has no alternatives and a stale body.** `adr/003-ui-embedding.md` L3, 8-30. Decision is Shadow DOM + own React copy; only iframe and Radix/Ariakit are mentioned. Not evaluated: light-DOM or lighter runtime (Lit/Preact), micro-frontend federation, iframe as default. Cost "~50-60 KB extra" is unsupported (React measured at 66 KB). Status "Proposed" while F26 and design-system treat it as binding. Body (Radix/Ariakit L27, `--draqen-*` internal tokens L21, Tailwind L29, `@font-face` on document L26, "10 properties" L39 with 9 listed) is contradicted by four amendments in the same file (S-1-M6).

**D-1-3. No set-level problem statement, goals/non-goals or success metrics for the UI program.** `ui_review_target.md` L9-21. No document states target customer scale or the criteria that justify the budgets (180 KB, 10k rows at 60 fps).

**D-1-4. The set is not self-contained.** Authority for perf budget, browser database, API conventions, F06/F07/F17/F29 contracts, plans, permission catalog sits outside the set. Statements are explicitly unverified: cost "~$6.6/mo, unverified" (ADR-012 L16), "R-F26-5 until it lands the client assumes poll", F17-U31 "requested".

**S-1-M6. ADR-003 and ADR-012 bodies contradict their amendments.** ADR-003: tokens `--draqen-*` (L21) vs `--dq-*` (L39); Radix/Ariakit (L27) vs own primitives (L40); Tailwind (L29) vs design-system D-ds-13; `@font-face` (L26) vs FontFace API (`design-system.md:72`). ADR-012: item 7 (L16) keeps 4/15/30 s while the amendment (L59) supersedes; item 1 (L10) `?scope=` vs F26:107-110 `sections/teams/days`; L3 says the amendment is "at end of file" but it is mid-file; item 10 (L19) DB name omits `:g<N>` from RULE-1. Related: Y-1-5 (design-system L12-15 "to be amended" notes left in spec; ADR-003 "Proposed" with four amendments).

---

## Major: cross-file contradictions (merged from D-1-6..18, S-1-M7, Y-1-9, Stage 6)

| Topic | Source A | Source B |
|---|---|---|
| Host reset | `design-system.md:34,337`: `:host{all:initial}` | `F26:846`: `all: initial` is NOT used |
| Container names | `design-system.md:1019-1020`: `dq-app`, `dq-pane` | `F26:846,987`: `dq` (mock: tokens on `.dq-root`) |
| Fonts | `design-system.md:33,72`: FontFace API, no `<style>` | `F26:846,433` RULE-3; `ADR-003:26`: `<style data-draqen-fonts>` in `document.head` |
| CSS strategy | design-system D-ds-13 (L1230): no CSS Modules | F26:846, D-F26-10 (1190): CSS Modules; ADR-003:29: CSS Modules or Tailwind |
| Fullscreen | F26:852, D-F26-8 (1188): overlay + Popover, rejects Fullscreen API | design-system:884: optional native `requestFullscreen()`; 08:341 |
| Fullscreen z-index | `--dq-fullscreen-z` (F26:436, 852) | `--draqen-fullscreen-z` (design-system:377, 884) |
| View Transitions | F26:901: fullscreen only | design-system:921, D-ds-10: standalone and fullscreen |
| Theme precedence | design-system:351: user > workspace > host > default | F26:922: default < instance < workspace < host < user; admin-workspace:30-31: host wins "if admin allows" |
| User custom themes | design-system D-ds-18 (L1235): no free-form user colours | design-system:357; preferences.md:7; F26:326, 982: user `custom_theme` JSON + editor |
| Font size | design-system:78: four scale steps 0.875-1.25 | F26:328, 924: small/medium/large (12.5/13.5/15 px) |
| Density | design-system:245-247: rows 32/40, controls 28/32 | F26:924: rows 28/36, controls 28/36; reviews.md:22: 36 px rows |
| Focus ring | design-system:261: default/thick/high-visibility | F26:340: default/strong |
| `high_contrast`, `reduce_motion` | design-system:164, 926: system/on/off | F26:337-338: booleans |
| Host shortcuts attr | F26:800: `all|modifiers|none` | design-system:982, 1232: `"off"` |
| Breakpoints | design-system:1015: tablet 640-1023 | F26:987, 849; responsive-pwa:7: 640-1024 |
| Touch target | responsive-pwa:8, F26:988, design-system:1015: 40 px tablet | design-system:255: 44 px coarse pointer |
| Native `<dialog>` | design-system 5.10 (597), 4.1: native `<dialog>` + `showModal()` | design-system:1072, D-ds-23 (1239): gated on spike F26-U46; mock audit:37, 115: Floating UI, no `<dialog>`; F26:1037: own portal root |
| Modal cap | design-system 4.1 (413): third dialog replaces lower non-dirty or is refused | 5.10 (601): refused |
| Board card move | design-system:734; mock README:98, audit:105: `Alt+Left/Right` | 08:132, 279, 331; D-ds-9: removed (browser back), replaced by `[` `]` |
| Reorder components | design-system:1070: `SortableList`, `TreeView` | F26:33: "there is no `Sortable` component" |
| Iframe fallback | design-system:778: same-origin | ADR-003:23: separate origin |
| localStorage | design-system:37: namespaced `localStorage` allowed | F26:92-93, 431 RULE-1: never; mock `usePersistentState.js` uses it |
| Offline phasing | shell.md:52, issue-detail.md:81, issue-list.md:44: Phase 2 (undefined) | F26:15, ADR-012:12: launch scope; planning.md:22 "Phase-2 build wave but in launch scope" |
| Embedded offline | responsive-pwa.md:13-14: memory cache inside host | F26 D-F26-12 (1192): IndexedDB queue allowed |
| Poll cadence | F26:416, 662-667, U14 (1068), 1123; ADR-012:16: 4 s / 15 s / 30 s; `rt.mode=poll` | ADR-012:55, 59; F26:688: configurable 1-60 s, default 5, hidden 60 s |
| Poll endpoint | F26:99, 129, 660, 663; ADR-012:16: `GET /v1/events/poll` | F26:688: `GET /v1/sync?since&scopes=` (no `scopes` in F26:113-120 contract) |
| Realtime config source | R-F26-5 (F26:160), F26:645: `GET /v1/me .realtime` | F26:675: `GET /v1/me/realtime-config`, absent from section 2.1 interfaces |
| p95 freshness | F26 "lists < 5 s p95" | ADR-012:67: default ~6 s |
| Bootstrap order | RULE-11 (443): views/projects/cycles/notifications p0, first 500 issues p1 | F26:133: meta p0, issues p1, views/notifications p2; default limit 1000 (111) |
| Bootstrap persistence | RULE-12 (444): `(entity, tier, cursor)` | F26:133: `(section, cursor)` |
| Bootstrap concurrency | F26:105: max 3 per user | RULE-11 (443), 8.8 (731): 4 |
| Routes | F26:891; mock: `/team/:teamKey/issues` | issue-list.md:6: `/teams/:key/issues`; also `/my` vs `/my-issues`, `/issues/KEY` vs `/issue/:key`, `/reviews/:prId` vs `/review/:id`, `/projects/:slug` vs `/project/:id`, `/teams/:key/queue` vs `/support/queue`; views-search-home.md:35 `/teams/:key/triage` |
| Navigation mode / member type | F26:259: `staff` | F26:27, 892: `internal` |
| Host properties | design-system:12, ADR-003:39: "10 properties" | nine listed (design-system 3.2) |

Fix guidance (D-1-6..18, S-1-M7): one owner and one table per rule (design system for tokens, fonts, CSS; F26 applies them); delete or mark historical superseded text; restate the p95 target as `interval + 1 s`; mark 5.10, 4.1, 4.2 provisional until U46 returns.

**S-1-M10 / D-1-18. Size and budget numbers differ.** First-load allocation: design-system:1148-1153 (React 66, store+router 14, sync 10, shell 18, kit 35, slack 27) vs F26:1055/U01 (68, 24, 17, 24, 28 + 12 CSS); F26:1012 core <=170 + entry 6 (=176, "4 KB headroom"); worker 17 KB (F26:1013), 45 KB (F26:1139), 10 KB (design-system 7.5); design-system:1155 counts worker in first load, F26:1021 excludes it. Lazy chunks: editor 110-130 (design-system:773), 140-160 (1161), 130 (F26:1055); charts ~7 (859), 12/21 (1171), 14 (F26); command menu 4.0/4.2/3 vs <=12 (F26:1015); diff viewer 4.5 (871) vs 6 (1172); `timeline`/`gantt` names for the same chunk. Mock README:23 154.9 KB vs audit:121 160.8 KB (over the 160 KB target); S5 skeleton 107.8 KB; mock adds ~47-53 KB with stub pages and no sync engine, and the doc itself says real components land 1.5-2.5x above stand-ins, so the 180 KB cap is at risk. ADR-003:40 still says 150 KB. Y-1-9 adds: one canonical table, referenced elsewhere.

**S-1-M11 / D-1-15, 16, 44. Mock evidence diverges from the specs it should demonstrate.** `COMPONENTS.md:19`, `COMPONENTS.md:15`: Board uses HTML5 DnD, rejected at design-system:444. Dialog/Drawer use Floating UI React (audit:37) vs D-ds-1 own primitives + `@floating-ui/dom`. README:102-105: default render is light DOM, Shadow DOM only with `?shadow=1`; portals go into `.dq-layers` not `.dq-layer-root`. `DraqenApp.jsx` appends `<style>` to `document.head` in light mode, unmounts synchronously (F26 RULE-3 needs a microtask check), lacks `api-url`/`tokenProvider`/`mode` API. `store/outbox.js` is a replay list, not the specified queue. `realtime/policy.js` defaults `instancePushEnabled: true` vs spec default effective poll. Spec components with no mock counterpart: Graph, Calendar/TimeField/DurationField, CommandMenu (in shell), Sheet. Mock shortcuts omit `Mod+\`, `[`/`]`, F14/F23/roadmap scopes. The mock is evidence for look and keyboard feel, not for the sync or embed contract; the target index should say so.

---

## Major: keyboard model

**D-1-20. `Mod+K` and `Mod+Enter` collide inside editors.** 08:12 (command menu, `allowInEditor:true`, F26:908) vs 08:87 and design-system:774-777 (editor link); `Mod+Enter` is submit (08:15), toggle checklist (08:87), open-in-new-tab on search (08:149); the comment composer is an editor. Neither is in the conflict table (08:267-284).
**D-1-21 / S-1-M8. `Mod+\` (sidebar collapse) is missing.** D-ds-9 (design-system:1226) says adopt into 08; 08 lacks it; mock `shortcuts.js` omits it; no browser-conflict entry; backslash needs AltGr on several layouts.
**D-1-22. `Mod+;` leader is a single point of failure** for the composer/KB/filter families (08:99-107), "unverified on AZERTY/QWERTZ/Nordic" (L100); `event.key` (F26:912) vs `event.code` rule unspecified.
**S-1-M8 further.** 08:16 `Mod+Shift+Enter` in Global while L97 says global bindings are unique and L275 says "no global binding"; `G M` (L32, L121), `G F` (L25, L123), `W` (L26, L237) duplicated; page specs lack keyboard sections where 08 defines scopes (dashboards 08:213-222, knowledge-docs 181-194, customers-support 196-202, admin-automation 224-232, planning 204-211, search 145-150, inbox, triage); 08:293-295, 350 embeds mock behaviour in a spec and conflicts with F26:472 RULE-36; 08:293 "disable single-key shortcuts" leaves plain `Esc`/`Enter`/arrows ambiguous (D-1-23); `W` is "a proposal" (issue-detail.md:64) and decided (L87).
**Y-1-7. About 30 "unverified" and ~20 "M (from memory)" bindings** (08:7, 24-25, 100, 298-345) have no single owner or verification step.

---

## Major: pages, inventory, templates

**S-1-M1 / D-1-28. Template non-conformance.** `13:3` requires purpose, roles, layout, components, states (empty/loading/error/no-permission), actions, keyboard, API, realtime, i18n keys, responsive, analytics. No spec follows it. shell.md lacks roles, components, i18n, analytics, responsive; planning, customers-support, dashboards, knowledge-docs, inbox and all admin specs lack states; only `reviews.md` has analytics (L76) and i18n (L73). Several specs are feature matrices with no layout (knowledge-docs, customers-support, admin-sla, admin-fields, dashboards). No product-analytics catalog; F26 telemetry (RULE-48, L484) is perf/error only yet `UiTelemetryBatch.attrs` (L397) accepts arbitrary scalar pairs, against "allow-listed" fields.
**S-1-M2 / Y-1-2 / D-1-25. Status labels inconsistent.** Inventory says "draft v0.1" for shell, issue-list, issue-detail, admin-teams, admin-access, admin-workflow, admin-workspace; those specs say "reviewed" in the footer (issue-list.md:61, issue-detail.md:90, admin-teams.md:46, admin-access.md:61, admin-workflow.md:34, admin-workspace.md:57; shell.md:65 "reviewed pending shortcut key"); dashboards, admin-automation, admin-integrations, admin-data, admin-fields have "draft v0.1" in H1 and "reviewed" in the footer. F26:3 says "ready for review" while holding open requests R-F26-1..5 and a degraded mode (L134). ADR-003 "Proposed" (L3) vs binding; F26:1175 "Accepted" only on ship.
**S-1-M9. Cross-page and admin structural gaps.** Preferences > Code reviews exists only in reviews.md:64 and inventory L34, not preferences.md:5-14 or F26 9.10 (L979); preferences.md:13 "screen-reader hints" has no `PrefsValues` property (F26:325-359); `admin.md:12` team pages (Issue types, Templates, Components, Email channel, Customer visibility) do not match `admin-teams.md:7-18` (Service desk, Defaults, Git, Collaboration and visibility, Realtime); admin-teams table omits the Realtime tab added at L29-30; admin.md:11 Workspace group lacks Regional and Realtime; no page spec owns PendingChanges/ConflictDialog states; `shell.md` 2.2 lacks the sync/realtime chip, pending-changes panel and sync popover that F26:694 places in the top bar; no "Preferences > Sync diagnostics".
**S-1-M5, D-1-29, Y-1-4. Missing component spec and stale references.** `reviews.md:3` requires design-system "5.37 code diff viewer"; the doc ends at 5.36. `reviews.md` uses `FileTree`, `CodeDiffView`, `CommitFilter`, `LabelPicker`, `AccountLinkBanner`, `ReviewModeSetting` (not in section 5; the mock has several); `ActionChordMenu` (08:100) and `WidgetGrid` also missing; gate dialog has no UI spec (F26:1031 delegates it outside the set); Reviews badge `counters.to_review` (reviews.md:18) is outside F26:295's allowed badges, F26:421 has no nav atom for Reviews, shell.md:23-28 has no Reviews item. `admin.md:30` "Pages to design next" is stale process text.
**D-1-26.** Mock inventory has ~95 pages; docs ~22 (see S-1-B1). Specs referencing no spec home: `admin-labels-components-versions` (points at admin-workspace.md which does not cover it), `reports` (points at dashboards.md with no Reports spec).
**D-1-43. Embedded URL and deep-link strategy undefined.** Share links `/s/<token>`, TV `/tv/<token>`, `/r/...` (reviews.md:48), `/new?title=...` (issue-create.md:13), `?peek=KEY`, `?filter=<base64url JSON>` (F26:901). In embedded mode the host owns the address bar and `route` is the only channel; filter-query length limits, resolution of shared links for host users, and who serves `/s/`, `/tv/`, public KB are undefined; F26's guard order (L479) assumes an authenticated member; guest-principal pages have no shell rules; `/new`, `/r/...`, `/tv/`, `/s/` are not in F26's always-allowed routes (L532).

---

## Major: sync correctness, security, durability (design critic)

- **D-1-32.** F26:134-135: server tiers, `scope_id`, manifest are not provided (F17-U31 unlanded); the client derives `complete_since` from the oldest loaded row. T1 "assigned/created/subscribed, all ages, cap 5000" and "never evict tiers 1-2" (RULE-22) cannot be computed client-side; RULE-19 treats local results as authoritative when coverage is "complete", so wrong flags give silently wrong lists. Gate local-authoritative results on server-supplied coverage, or force `partial` until U31 lands.
- **D-1-33.** Bootstrap costs 5 units per page; a 100k bootstrap is ~100 pages (~500 units) alongside deltas costing "2 + 0.05/entity" every 5 s per active user; RULE-30 (429 pauses the whole mutation queue) lets a bootstrap throttle writes. No per-plan budget analysis.
- **D-1-34.** F26:1173 treats DB schema bumps as safe via wipe-and-rebootstrap; a deploy forces every active client to re-bootstrap (11 MB gzip at 100k, 5.6 MB at 50k) with no jitter, staggering or server-side throttle; `rebootstrap_total` alarm exists with no mitigation; server generation cost (visibility-filtered, serverless) is unproven.
- **D-1-35.** F26:139, 157 (R-F26-2): client UUIDv7 ids accepted only within +/-24 h of server time; offline longer than a day or clock skew fails creates with `validation_failed` and the mutation goes to `failed`, contradicting the offline-write promise. No remediation (re-mint or server remap); state uniqueness by `(workspace_id, id)`.
- **D-1-36.** Embedded IndexedDB lives in the host origin; any host or third-party script can open `draqen:<ws>:<user>:g*`; ADR-003:22 says Shadow DOM is not a sandbox; F26:1134 "host cannot read engine data except `getDiagnostics()`" is not enforceable; data at rest is plaintext; `ui.session_idle_wipe_hours` is standalone-only (RULE-50, L486, default 0); hidden-tab Authz invalidation lag up to 60 s. State a threat model; offer `storage="memory"`, optional host key encryption, embedded idle/TTL wipe.
- **D-1-37.** Safari/ITP may evict script-writable storage after ~7 days; `navigator.storage.persist()` only in standalone (F26:721, 995); embedded Safari can silently lose unsent mutations (reviewer relied on general browser behaviour; verify).
- **D-1-38.** RULE-31 (F26:465): on 409 scalar fields are re-sent with the fresh version, so a replayed queue hours or days later overwrites others' newer edits with only a toast (D-F26-11 accepts it); require manual resolution when the base is older than a threshold.
- **D-1-39.** CSP-blocked workers force the inline engine (D-F26-7), measured at 10-20 long tasks above 5k issues; no statement of what a 50k-issue user gets; `EngineBoundary` (L999) names server-only mode for failures, not CSP-blocked workers.
- **D-1-17.** See table (p95 "< 5 s" cannot hold at a ~6 s default).

---

## Major: accessibility and contrast

**D-1-40.** Default colours fail the doc's own contrast rules (reviewer's own calculation against white): `--dq-status-triage #E2873B` ~2.7:1, `--dq-status-started #D9960B` ~2.5:1, warning solid `#F5A524` ~2.0:1, chart yellow `#F2B01E` (L201) ~1.9:1 (rule L396 requires 3:1 for icons/glyphs); `--dq-danger-9 #E5484D` with white text ~3.9:1 (L132, L153; text requires 4.5:1). The auto-darken rule (L191) covers only admin overrides. The mock diverged (`danger-9 #D13438`, `neutral-10 #62686F` vs spec `#E5484D`, `#7C828B`); `contrast-pairs.json` cannot be run against what the doc states.
**D-1-41.** `Mod+K` link popover and slash/mention lists use `aria-activedescendant` on the editor element (design-system:777, 1056); ARIA id references cross shadow roots only within one root (L38); unverified until U46.

---

## Major: markup and typography defects

- **S-1-M3.** `design-system.md` has two `### 6.9` (L1002, L1060) and 6.13 (L1048) precedes the second 6.9; "see 6.9" (L13, 216; ADR-003:56; D-ds-20) is ambiguous. Unnumbered H2s mid-sequence: `admin-teams.md:29`, `admin-workspace.md:40` ("## Realtime"), F26:1211 ("Browser database"), ADR-012:71. F26 section 8: 8.2.x labels are bold run-in text; 8.2.5 (L610) appears after 8.3 (L572); the 9.1 tree (L738-783) is stale vs work units (missing `platform/host/`, `responsive/`, `sanitize/`, `textscale/`, `input/`, `dnd/`, `sync/realtime/`). F26:17 garbled sentence ("F25 is billing, not the kit: Popover, Dialog..."). design-system:1166 contains an unresolved editorial question in a table cell ("Board + DnD kit already in core?"); design-system:677 a stray question ("no dimmed scroll lock if embedded? still modal").
- **S-1-M4.** Unescaped `|` inside table cells in `design-system.md` (L490, 527, 538, 558, 561, 596, 616, 645, 732, 763, others) breaks columns; F26 escapes correctly (L27, 827); empty header rows (`| | |`) at L488, 526, 537, 557, 582; `08:122` has a 3-cell row in a 4-column table (Stage 6 also: rows 122-123); `COMPONENTS.md` Notes cells are truncated mid-code-span (L38, 40, 98, 99, 107, 138).
- **S-1-M5 (links).** All target links are absolute filesystem paths (`ui_review_target.md:25-72`); in-set links to files outside the set are broken (`ADR-012:72`, `F26:1212` to `../browser-database.md`, `../browser-db/index.html`, `../diagrams/A13...`); most cross-references are backticked names with no link; ADRs 006, 007, 008, 009 are cited as authoritative (`design-system.md:3`) but not linked from the index; `design-system.md:12` says "ADR-003 to be amended" though the amendment exists (ADR-003:38).

---

## Major: style (Y-1, partial read)

- **Y-1-1.** `design-system.md:5` "a Linear-class UI that feels smoother"; ADR-012:1 'the "smoother than Linear" decision', L3, L6; `08:1` "Linear-compatible", `08:3` "zero relearning": competitor comparisons with no measure. The metrics that follow (100 ms, 60 fps, INP < 100 ms) are the requirement; drop the comparative framing (Y-1-12: do not put "smooth" in quotation marks).
- **Y-1-3.** `13-ui-pages-inventory.md:28` stray prose splits the table (also S-1-B1).
- **Y-1-4.** `ui/admin.md:30` stale "to design next" list; `admin-notifications` still listed with no file.
- **Y-1-5.** `design-system.md:12-15` review-process text left in the spec ("Conflicts found while reading the ADRs ... to be reflected back").

## Nit

- **Y-1-6.** Subjective filler: "friendly 403 page" (shell.md:57), "friendly" (inbox.md:1), "by accident" (design-system:30), "usually" (75), "friendlier to CSP" (73), "sensible defaults" (issue-list.md:21), "smooth" (issue-list.md:56), "no jank" (ADR-012:22, 27), "Everything above" (F26:15, 19).
- **Y-1-7a.** Hedges naming no decision: design-system:54 CSP `style-src-attr` "to verify"; design-system:75 "usually"; 08:24 "V (Linear), Draqen TBD"; 08:25 "unverified" in a column of V/M/Draqen.
- **Y-1-8.** Redundancy: design-system:109 vs 385-388 (white text >= 4.5:1); 477 "allowed, discouraged"; 08:293 repeats "every action stays reachable from the command menu"; 08:5, 97, 107 repeat the Mod+K rule; ADR-012:3 two "Amended Nov 17" fragments; ADR-012:16 one very long item.
- **Y-1-9a.** Motion: design-system:278 `--dq-dur-base` 140 ms (consistent with ADR "120-180"); L543 exit "90 ms" vs `--dq-dur-fast` 80 ms and "exits ~25% faster" (L286); use token names. `08:5` "Alt+C ... V" vs `08:335` Alt+C as a Windows/Linux menu-mnemonic conflict.
- **Y-1-10.** Unexplained ids (S7 H12, C-1, F17-U31, RULE-42, D-ds-14, Q1, L3, L5, X1, H1-H5, G4/G7/G13), dates without year ("Nov 16/17/19"), process markers ("owner decisions", "answered Nov 17"), first person (`shell.md:64` "that I could find"; `admin-workspace.md:9` "you said... as far as I know").
- **Y-1-11.** F26 embeds whole OpenAPI YAML (L176-398) duplicating behaviour notes (L170-174); "x"/"+/-" vs "~" for approximation; `08:99, 111` "G Shift+P" vs "G P".
- **S-nits.** `design-system.md:1213` titled "DECISIONS-NEEDED" holds closed decisions; F26:1193 notes a decision-ID collision (D-F26-1 vs `DECISIONS-ANSWERED.md`); `design-system.md:3` "every file in `ui/`" is not a usable reference; ADR-003 amendments have no changelog and inconsistent titles; competing "first load" statements (F26:1013, design-system:1155, README L9-10); `COMPONENTS.md:116` ShortcutRow note describes `chordOf`; `inventory.js:84` refers to `16-editions-and-plans.md` outside the set.
- **D-1-19, D-1-42, D-1-45..47.** Container name `dq` vs `dq-app`; tokens on `:host` (design-system:44) vs `.dq-root` (mock `semantic.css`); max 2 modal levels (L601) vs command menu z 450 "above dialogs" (L300), key-ownership table needed for `role="grid"` rows with roving `tabindex` and single-key shortcuts (design-system:713); `admin-workspace.md:9` says `ui_string_overrides` are not exposed in admin while `design-system.md:970` says admin-overridable; F26 OpenAPI copy marked `x-owner: F17 ... Do not diverge` with a CI diff job (L1117) mentioned but not evidenced; Safari 16.4 floor retained while popover, `:user-invalid`, `light-dark()` and view transitions need fallbacks, and the audit flags revisiting the floor as open (L71).

---

## Overlaps with earlier stages

Most contradiction rows repeat Stage 6 findings 1-17 (see `comprehension_report.md`) and Stage 5 zoom-out A3, A6, A15 (see `zoom_out_report.md`). The new Stage 7 content is: alternatives and structure gaps (D-1-1, D-1-2a, D-1-3, S-1-B2), page-spec non-conformance with the data contract (D-1-31), sync correctness and security risks (D-1-32 to D-1-39), contrast failures (D-1-40), the markup defects (S-1-M3, M4), the mock-vs-spec divergences (S-1-M11), and embedded deep links (D-1-43).

## Summary by severity (round 1, unresolved)

- Blockers: D-1-1 (no alternatives for sync architecture), px vs rem (D-1-5), D-1-31 (page specs vs data contract), S-1-B1 (inventory), S-1-B2 (mandatory standard sections).
- Majors: the contradiction table (about 35 rows), D-1-2a, D-1-3, D-1-4, M-series structural findings, keyboard collisions, D-1-32 to D-1-39 sync and security, D-1-40 contrast, markup defects, Y-1-1 and Y-1-2.
- Nits: Y-1-6 to Y-1-11 and the nit list above.
- Not run: none. Style read only part of the set (see above); unread areas may hold further findings.
