# Contributing to draqen-ui

Binding docs live in the `docs` repo: `ci-cd.md`, `features/F26-ui-shell-sync-engine.md`, `design-system.md`, `adr/003`, `adr/012`, `testing-strategy.md`, `features/_CONVENTIONS-v2.md`. Layout: `docs/repo-layout.md` in the docs repo.

## Work-unit workflow

1. One unit ID from a feature doc (section 10), e.g. `F08-U12`. One unit = one branch = one PR.
2. Branch `<type>/<unit-id>-<slug>`, `[a-z0-9-/]`, <= 60 chars; short-lived (< 400 changed lines).
3. Test first for `RULE-n`; run `npm run lint test`, `npm run test:e2e -- <feature>`, `npm run size` before pushing.
4. Conventional Commits `type(scope): summary`, footer `Unit: F08-U12`. Never push to `main`; merge queue after CODEOWNERS review.
5. You edit only `src/features/<your-feature>/` and `e2e/tests/<your-feature>/`. Platform, ui-kit, scripts and CI changes go through their owners.

## Small files and imports (Biome and `scripts/check-max-lines.mjs` enforced)

- Biome formats and lints JS, JSX, JSON and CSS. YAML, HTML and Markdown are no longer format-checked (Prettier did); keep them tidy by hand.
- Plain JS + JSDoc (`// @ts-check`, `npm run typecheck`); no hand-written TypeScript. The only `.ts` files are the generated API client in `src/platform/api/generated/`.
- Components <= 150 lines, hooks (`use*.js`) <= 100, ui-kit files <= 200, functions <= 40, one component per file.
- Features import only `@/platform` and `@/ui-kit` barrels, never another feature or deep paths (`no-restricted-imports`). Features talk through the store, events and routes.
- Reuse ui-kit components and platform hooks; do not add a second picker, toast or fetch layer. No moment/lodash/Axios.
- Every string is an i18n key; no `document.body` portals; no host storage keys (Shadow DOM rules).
- Bundle: first load <= 180 KB gz (`.size-limit.json`); dependencies > 5 KB gz need a PR note and a size entry.
- Boot chunk limit is 32 KB gz. Everything new in the shell must be lazy-loaded. Re-review the limit when headroom drops under 3 KB.

## API contract and generated client

`src/platform/api/contract.version` pins one `contract-v<date>-<sha7>` prerelease of the API repo (and the sha256 of its `openapi.yaml`). `npm run gen:api` downloads that asset with `gh` (or reads `DRAQEN_OPENAPI_FILE`), verifies the sha256 and writes one RTK Query file per OpenAPI tag to `src/platform/api/generated/` (`api.injectEndpoints` on `rtk-base.js`). Never edit those files.

- Bump: `npm run gen:api -- --bump` pins the newest release and regenerates; commit the pin and the generated files together.
- Use: a feature imports only its tag file (`generated/<tag>.ts`) from its own lazy module, so nothing lands in the first-load chunks.
- `npm run check:api` (part of `lint` and CI) fails when a generated header disagrees with the pin, or when regenerating from the pinned spec differs from what is committed. The second check is skipped with a message when the spec cannot be fetched.

## CI test selection

A pull request runs only the unit tests and Playwright specs its change can affect (lint, typecheck, build and the size budget always run). Pushes to `main`, the merge queue, `workflow_dispatch` and the scheduled run (03:00 and 18:00 UTC) run everything in all three browsers, and a red scheduled run opens the issue `Scheduled full pipeline failing` (label `scheduled-full`, report-only). Shared files (`package.json`, lockfile, tool configs, `.github/**`, `tools/**`, `scripts/**`, `src/app/**`, `src/element/**`, tokens) and anything the selector cannot map run everything.

- Force a full run with the label `ci:full` or the token `[ci full]` in the PR title or a commit message. Editing the title alone does not re-run CI: push a commit or use the label. Use it when a change reaches further than imports show (a test that reads a file by path, environment-driven behaviour).
- A test that reads files by path must be mapped in `PATH_TESTS` (or allowlisted) in `tools/ci/impact/rules.mjs`; a guard test enforces it.
- Never add path based skips to the workflow by hand: change `tools/ci/impact.mjs` or `tools/ci/impact/` and add a test.
- The artifact `impact-plan-ci` of each run is the miss log. If a selected PR later breaks something on `main`, compare it with the failure and add a rule or a mapping.
- Details, rules table and rollback (`CI_IMPACT_MODE`): [.github/workflows/README.md](.github/workflows/README.md).

## Decisions

ADR index: `docs/ADR.md`.

## Browser support and modern web policy

- Browser support: evergreen Chromium, Firefox, Safari 16.4+. Baseline Widely available features need no fallback; Newly available features only with a guide-backed fallback; Limited availability (anchor positioning, Sanitizer API, Temporal, `closedby`) is progressive enhancement only. Never load a polyfill unconditionally. Details: `docs/design-system.md` 6.9.
- For any UI, CSS or client-side JS work, search `modern-web-guidance` first (`npx -y modern-web-guidance@latest search "<query>"`), then follow the retrieved guide and its fallbacks.
- HTML goes through `platform/sanitize` only; font sizes are `rem` tokens; Enter-submit uses `useImeSafeEnter`.

## Code intelligence (GitNexus)

Phase A, advisory.

- GitNexus is advisory: callers, execution flows and file-import blast radius for Go and JS. It never decides which tests run.
- It does not see SQL, YAML, contract or build-tag couplings. Those stay with `tools/ci/impact` and the CI selector.
- Index only in your own worktree or clone, never in the shared main checkout. The index (`.gitnexus/`) is local and never committed.
- (Re)index with: `gitnexus clean --force && gitnexus analyze --index-only`. Re-index fresh after the commit changes; incremental re-index across commits gave wrong results.
- Never run plain `gitnexus analyze`: it rewrites CLAUDE.md/AGENTS.md and creates `.claude/skills`.
- Before deleting a worktree run `gitnexus clean --force` to drop its registry entry.
- Licence: GitNexus is published under PolyForm Noncommercial 1.0.0 (commercial use needs a separate licence from its authors). It is a known restriction: use it only as an optional local, advisory aid, never in CI, never as a dependency of anything we ship.
- Do NOT write index statistics or counts (nodes, edges, symbols, flows, clusters, sizes, timings) into CLAUDE.md, docs or PR text as facts: they differ per developer machine, branch and moment. Query the live index instead.
