# Stage 6: Comprehension Test report

Reviewer: `egm-comprehension` (fresh session). Target: `egm-review/ui_review_target.md`; design files read from `egm-review/set/` (copy of originals). No document standard applied. Line numbers refer to the files in `set/`.

Coverage: the reviewer read the target index, all 23 page specs, the pages inventory, `design-system.md` (1-1240), `08-keyboard-shortcuts.md` (1-350), F26 (1-1212), ADR-003 and ADR-012 in full. It did not read the mock (evidence only). It could not read files the set references but does not include: F02, F05-F25, F27-F29, ADR-004/006/007/008/009/011, `15-performance-budget.md`, `12-api-conventions.md`, `11-data-model.md`, `browser-database.md`, `catalogs/*`, `features/_CONVENTIONS-v2.md`, spike reports S3/S5/S7. Terms defined only there are reported as gaps.

## What this proposes

The set specifies the UI for Draqen, a Linear-style product covering issue tracking, service desk, projects and planning, dashboards, docs and knowledge base, and code reviews. The UI ships as one custom element, `<draqen-app>`. It runs inside a Shadow DOM, with its own React copy and an own component kit (`ui-kit`), and it mounts in a host page in three modes: embedded, fullscreen and standalone. The set also describes a local-first sync engine, 23 page specs, a design system and a keyboard map. Each browser keeps a scoped copy of the user's data in IndexedDB and in a worker. Reads, filters and sorts run locally. Edits apply optimistically and queue for sending. Changes arrive by delta sync, with push for a few objects (hybrid realtime) and polling for everything else. The shell, theme, i18n and preferences are server-driven. Navigation comes from `GET /v1/me/navigation`, preferences from `/v1/me/prefs`, and tokens from `--dq-*` with a small `--draqen-*` host input surface. ADR-003 (embedding) and ADR-012 (sync) are the governing decisions, and `design-system.md` and F26 are the build contracts.

## How the existing system works, per this document

The set describes a backend that already has issues, teams, workflows, roles and permission atoms, settings with inheritance, a `change_log`, and `/v1/sync*` and `/v1/events*` endpoints. Those backend pieces are specified in other files that are not in the set (F17, F06, F07, F12, `browser-database.md` and others). The page specs mostly describe screens against REST resources (`GET /v1/issues/...`, `/v1/notifications` and similar). They read as a refetch-and-invalidate model with SSE invalidation. F26 and ADR-012 instead describe a local-first engine behind `@draqen/platform`, where features never fetch or touch IndexedDB. The set never says how the page specs map onto that engine. Realtime is described as "push for open issue, inbox and thread, poll the rest". Later amendments say default deployments have no push at all and poll about every 5 s. The set also records many amendments and "Spike patch" notes layered over older text. The reviewer could not always tell which statement is current.

## Findings

### Blockers

**1. Blocker: polling interval and polling endpoint cannot be stated consistently.**
- Cadence: visible-tab polling is 4 s in F26:416, 663, 1123 and ADR-012:16; it is `realtime.poll_interval_s`, default 5, range 1..60, in ADR-012:55 and F26:688. Hidden-tab polling is 30 s in F26:416, 663, 667, 1123, versus 60 s in ADR-012:55 and F26:688.
- Endpoint: `GET /v1/events/poll` in F26:129, 660, 663 and ADR-012:16; a batched `GET /v1/sync?since=&scopes=` with `If-None-Match` in F26:688. The contract in F26:113-120 says "F17 owns and wins; do not diverge", yet has no `scopes` parameter.
- Config source: `GET /v1/me .realtime` (F26:645) versus `GET /v1/me/realtime-config` (F26:675); F26:160 (R-F26-5) still describes the old shape.
- F26:1123 still tests `rt.mode=poll`, a name ADR-012:59 says is superseded. F26:644 says the old pseudo-code "remains valid for the frames and loops" while its numbers are wrong.
- A reader cannot tell what the client sends or how often.

**2. Blocker: pixel versus rem text units contradict inside `design-system.md`.**
- Line 7: sizes are px, "never rem, see 1.5". Line 78: "We never use rem/em for layout", text driven by `--dq-font-scale`. Lines 216 and 1067: text and control-height tokens are rem and `font-size: Npx` is a lint error. Density tables (241-257) and code in 2.13 are px.
- Line 216 points to "6.9", which exists twice (1002, 1060). F26 U43 (1097) follows the rem version. Which rule governs implementation cannot be determined.

### Major

**3. First-load budget and allocation differ across files.** design-system 7.5 (1146-1155): React 66, store+router 14, sync shell 10, app shell 18, kit 35 = 170. F26 U01 (1055): react 68, store+router 24, sync shell 17, shell 24, kit 28 JS + 12 CSS. F26 9.15 (1012-1021): entry 6 + core 170 = 176, "4 KB headroom". Worker is 17 KB (F26:1013), 45 KB (F26:1139), 10 KB (design-system 7.5). design-system:1155 counts the worker in first load; F26:1021 excludes it. ADR-003:30 still says "~50-60 KB extra".

**4. Theme precedence is stated two ways.** design-system 3.1 (351): user > workspace branding > host theme > default. F26:922: code defaults < instance branding < workspace branding < host theme < user custom theme (host beats workspace branding). admin-workspace.md:30: host wins only "if admin allows". D-ds-18 (design-system:1235) says users get no free-form theme overrides and custom theme JSON is for workspace admins only; F26:326 (`custom_theme` per user), F26:982 (user custom-theme editor) and design-system:357 (user layer) contradict it.

**5. Shadow-root CSS and fonts contradict between design-system and F26.**
- design-system:34, 337 use `:host { all: initial }`; F26:846 says it is NOT used.
- design-system:72-75: fonts via `FontFace` API, "no `<style>` injection"; F26:846 and RULE-3 (433) inject `<style data-draqen-fonts>` into `document.head`; design-system:33 allows only three document writes and this is not one.
- F26:846 and D-F26-10 (1190) choose CSS Modules; design-system:7 and D-ds-13 (1230) forbid them; F26:17 says design-system wins.
- Container is `dq` on `:host` (F26:846, 987) versus `dq-app` on `.dq-root` (design-system:340, 1019). `.dq-layer-root` placement differs (F26:837 vs 856).

**6. Density, font size and focus-ring values do not match.** Rows 32/40, control 28/32 (design-system:243-246) vs rows 28/36, control 28/36 (F26:924); reviews.md:22 uses 36 px rows while design-system:258 says rows are "exactly these values". Font: four scale steps (design-system:78) vs three px values 12.5/13.5/15 (F26:924) and `small|medium|large` (F26:328). Focus ring `default|thick|high-visibility` (design-system:261) vs `default|strong` (F26:340). `high_contrast` and `reduce_motion` are booleans (F26:337-338) vs system/on/off (design-system:164, 926). Tablet touch targets 40 px (responsive-pwa:8, F26:988, design-system:1015) vs 44 px for coarse pointers (design-system:255). Tablet boundary 640-1023 (design-system:1015) vs 640-1024 (F26:987, responsive-pwa:7).

**7. Native `<dialog>` is both decided and gated.** design-system 5.10 (597): native `<dialog>` + `showModal()`; 4.1 portals into `dialog[open]`. design-system:1072 and D-ds-23 (1239): adoption waits for spike F26-U46. F26:1037: "we use our own portal root". ADR-003:55: native dialog is "the target". Modal cap: third dialog "replaces the lower non-dirty one or is refused" (4.1, 413) vs "refused" (5.10, 601).

**8. Other design-system rules that conflict.** design-system:884 allows optional `requestFullscreen()`; D-F26-8 (F26:1188) rejects it; 08:341 says "Draqen fullscreen is not browser fullscreen". Iframe fallback is "same-origin" (design-system:778) vs "separate origin" (ADR-003:23). design-system:1070 lists `SortableList` and `TreeView` as reorder surfaces; F26:33 says "there is no `Sortable` component". View Transitions "standalone and fullscreen" (design-system:921) vs "fullscreen only" (F26:901). Stray unresolved question at design-system:677 ("no dimmed scroll lock if embedded? still modal"). `--draqen-*` surface called "10 properties" (design-system:12, ADR-003:39) but nine listed (3.2); F26 uses `--dq-fullscreen-z` (436, 852), not a defined token.

**9. Keyboard contradictions.** Board card move `Alt+Left/Right` (design-system:734) vs removed as browser back/forward and replaced by `[` `]` (08:132, 331; design-system:724 itself notes the conflict). `Mod+\` (sidebar collapse, design-system:660, D-ds-9 at 1226) is "adopted into 08" but 08 lacks it. `Mod+K` is command menu (08:12; F26:908 `allowInEditor: true`) and editor link shortcut (08:87, design-system:776) with no stated winner. `Mod+Enter` is "toggle checklist item" (08:87) and "submit comment" (08:15); design-system:776 puts both in one bullet. Host attribute `shortcuts="off"` (design-system:982, 1232) vs `none|modifiers|all` (F26:800). 08:293 says rebinding is "configurable later (L3)" (08:3) then specifies it as present. Scope names differ: `review-files` (08:255) not in reviews.md:51; scope lists in 08:97 and F26:911 differ.

**10. Page-spec realtime behaviour does not follow ADR-012.** issue-list.md:50 "workspace changed event, refetch visible window"; issue-list.md:56 "first page of 50 ... server"; inbox.md:25 and customers-support.md:34 assume SSE invalidations; shell.md:60 lists `GET /v1/events`, while ADR-012:63-67 and F26:416 say default deployments are effective poll with no push. issue-detail.md:81 specifies a "409 conflict toast with reload", while F26 RULE-31 auto-resends scalar changes and uses a dialog only for `manual` fields. ADR-012:35 and F26:94 require each UI feature to declare entities, local indexes, mutations and server fallbacks; no page spec does.

**11. "Phase 2" versus launch scope.** shell.md:52, issue-detail.md:81, issue-list.md:44 put offline and WIP limits in "Phase 2"; phases are never defined. F26:15 puts offline in launch scope; ADR-012:12 says "offline is not a separate feature". planning.md:22: "Phase-2 build wave but in launch scope".

**12. Bootstrap order differs.** F26 RULE-11 (443): views, projects, cycles metadata, recent notifications in priority 0, "first 500 issues" in priority 1. F26:133: `meta` p0, `issues` first page p1, `views` and `notifications` p2; default `limit` 1000 (line 111). RULE-12 (444) persists `(entity, tier, cursor)`; F26:133 persists `(section, cursor)`. ADR-012:10 still uses `?scope=`. DB naming: `draqen:<ws>:<user>` (ADR-012:19, F26:549) vs RULE-1 (431) adding `:g<N>`.

**13. "Overlay" has two meanings.** The optimistic-mutation overlay (RULE-28, 8.4 at 624) and the persisted per-row delta overlay on segment records (F26:557, 610), used in the same sections without distinction.

**14. `signOut` conflicts with the wipe rule.** `el.signOut({wipe=true})` (F26:817) implies wipe can be turned off; RULE-24, ADR-012:19, F26:1211 say "sign-out always wipes, no knob". D-F26-5 (1185) recommends a confirm dialog in standalone.

**15. Inventory problems (`13-ui-pages-inventory.md`).**
- Missing rows: `ui/admin.md` and `ui/admin-fields.md` not listed (13:5-34). No pages listed for the customer portal (My tickets, New ticket, KB, profile), standalone login, onboarding checklist, share-link pages (`/s/<token>`, `/tv/<token>`, `/r/...`), admin notifications and billing, or the instance console. All are referenced elsewhere: issue-create.md:52, knowledge-docs.md:10, shell.md:46, 57, dashboards.md:13-14, reviews.md:48, admin.md:18-19, 30, 08:119-120. admin.md:30 lists `admin-notifications` as "to design next"; no such doc exists.
- Status mismatches: shell, issue-list, issue-detail, admin-teams, admin-workflow, admin-access, admin-workspace are "draft v0.1" in the inventory (13:7-22) but "reviewed" in their own files (for example shell.md:65, issue-list.md:62, issue-detail.md:90).
- Layout: line 28 is prose that splits the table, leaving rows 29-34 outside it. Line 3 mandates sections (states, i18n keys, realtime events, analytics events, responsive) that most specs lack; only reviews.md has analytics; admin specs mostly lack states and empty or no-permission cases.

**16. Referenced components and routes are not specified.**
- reviews.md:3 requires "design-system 5.37 code diff viewer"; the design system ends at 5.36. reviews.md uses `FileTree`, `CodeDiffView`, `CommitFilter`, `LabelPicker`, `AccountLinkBanner`, `ReviewModeSetting`. 08:100 uses `ActionChordMenu`; dashboards need `WidgetGrid` (named in design-system:1070). None is in section 5.
- The gate dialog (central to `gate_failed`, board drops, create) has no UI spec; F26:1031 delegates it to the workflow feature (outside the set).
- Navigation: F26:295 allows only `inbox_unread|triage_count|none` badges, but the Reviews badge is `counters.to_review` (reviews.md:18); F26:421 has no nav atom for Reviews; shell.md:23-28 has no Reviews item.
- F26:694 links "Preferences > Sync diagnostics" and reviews.md:65 adds "Preferences > Code reviews"; preferences.md lists neither. "Dock peek" and "follow selection" prefs (design-system:616-617) are not in `PrefsValues`. `default_issue_layout` has no `graph` option (F26:355) though views-search-home.md:14 lists it.

**17. Routes are inconsistent.** F26:891 `/team/:teamKey/issues`; issue-list.md:6 `/teams/:key/issues`; views-search-home.md:35 `/teams/:key/triage`; customers-support.md:21 `/teams/:key/queue`; issue-list.md:6 lists `/triage` and `/queue` as sub-paths of issues. F26:259 calls the navigation mode `staff`; F26:27 and 892 call the member type `internal`.

### Gaps: terms and sources not defined in the set

**18. Major: requirement and catalog codes used as authority, never expanded.** X1 (shell.md:36, admin.md:24, admin-teams.md:19), D4 (issue-detail.md:27, issue-create.md:29), R2.3, R7.6, R9.3, R11.1/3/4, B15, C3, C10, O2/O4, Q1 (ADR-012:12), L3/L5 (08:3, ADR-003:36), P2/P3, G4/G7/G11/G13/H1-H5/I1-I6/M1.

**19. Major: feature numbers are not decodable.** F05-F29 fill 08 and the page specs with no feature index. "F12" means the Documents editor (08:105) and the text-query or filter feature (issue-list.md:47, views-search-home.md:3); 08:144 puts filters in F07.

**20. Major: the set never explains the product or the prototype it copies.** No paragraph says what Draqen is. "Linear-class", "Linear-compatible", "as Linear", "Asks-style", "Linear-style headers" assume the reader knows Linear. "Host dashboard" and "our dashboard" (ADR-003:9, 32) are undefined, as is `commerce-api` (issue-create.md:13). "Company", "organisation", "customer org" and "workspace mode is cross-company" are blurred (admin-access.md:49-50, customers-support.md:16, planning.md:36). "Instance", "deployment", "instance console" are undefined.

**21. Major: core domain concepts lack inline definitions.** "Gate" is defined only by example (admin-workflow.md:15); same for "triage" and "member type". "Ticket" vs "issue" is never reconciled (issue-list.md:62, customers-support.md:24). "Plan entitlement" and "auth realm" are defined by usage only. "Scope" has at least five meanings (sync, permission, shortcut, realtime at F26:680, scoped overrides). "Mode" has at least four (embedded, staff/customer, realtime mode, `reviews.mode`). "Tier-A" (F26:57, 872) is undefined. "Reviews" means code review, access review (admin-access.md:6) or cycle review notes.

**22. Major: evidence codes and external files carry rules.** Spike labels ("Spike patch (Nov 19), S7 H12/H14, S5, S3, D8"), "INTEGRATION-REPORT, task B", F17 "RULE-42/43", "F17-U31/U32", "F27 6.7", the ADR-007 TipTap schema, and `15-performance-budget.md` as owner of budget numbers are used as authority and are not in the set. Dependent items include `/v1/me/realtime-config`, `/v1/events/ticket`, `/v1/version`, `/v1/search/quick` and the `PollTransport` request format.

### Nits

**23. Garbled or malformed text and small mismatches.**
- F26:17 reads "F25 is billing, not the kit: Popover, Dialog, VirtualList...". RULE-31 (465): "server order wins: mine, being later, overwrites".
- 08:122-123 rows have the wrong column count. design-system has duplicate section numbers 6.9 (1002, 1060).
- Pages titled "draft v0.1" while their Status line says "reviewed".
- 08 marks ~20 bindings **M** ("from memory, verify before implementing"), still unresolved.
- design-system:1070 and F26:33 differ on reorder components.
- F26 shadow-root skeleton (9.2.4) builds `<style data-dq-base>`; design-system 1.4 only adopts sheets.
- F26 RULE-5 allows `pagehide`; design-system:35 does not list it.
- `data-font`, `data-targets`, `data-focus` (F26:923) are not in design-system:25.
- ADR-003:3 is "Proposed" while its amendments and F26:13 treat it as decided; its body (27, 29) still recommends Radix, Ariakit, Tailwind and CSS-in-JS rules.
