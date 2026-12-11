# CI workflows

## Test selection and the scheduled full run

A pull request runs only what its change can affect. Every push to `main`, every `merge_group`, every `workflow_dispatch` and every `schedule` run **everything**, so the full pipeline is the safety net behind the selection. The rules live in `tools/ci/impact.mjs` and `tools/ci/impact/` (plain JS with JSDoc, unit tested), not in workflow YAML. Design: `docs/build/CI-IMPACT-AND-SCHEDULED-FULL.md` in the docs repo.

### Modes

The repo variable `CI_IMPACT_MODE` picks the mode:

- `select`: the computed plan is enforced on pull requests.
- `shadow`: the plan is computed and reported, but everything runs.
- `full`: roll back, everything runs. Unset, empty or unknown also runs everything.

### The plan

Outputs of the `select` job (composite action `.github/actions/select`): `full`, `run_unit`, `run_e2e_smoke`, `run_e2e_browsers`, `run_build`, `unit_scope`, `e2e_specs`. The job summary shows the computed plan, the rule that decided and the effective plan; the artifact `impact-plan-ci` (the miss log, 30 days) holds the computed plan and the changed files. Compare it with what a PR really needed when something slips through.

| Change                                                                                                                                                                                                                                                                                                                                     | Runs                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Markdown, `docs/**`, `LICENSE` only                                                                                                                                                                                                                                                                                                        | lint only (`lint` includes typecheck)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `src/**` (not shared, see below) and `locales/**`                                                                                                                                                                                                                                                                                          | lint, build and size budget always. Unit: the tests in the changed directories plus the tests of every transitive importer (static import graph: `import`, `export from`, `import()`, `@/` alias, `/src/...` literals, `import.meta.glob`). A changed test file selects itself; a `locales/**` change adds the i18n tests; a changed `feature.js` or `locales/**` file adds the registry tests; tests that read files by path are selected by the `PATH_TESTS` map in `tools/ci/impact/rules.mjs` (any `src/**/*.css` selects `check-css.test.js` and `dq-css.test.js`, `src/platform/theme/*.json | css`the contrast and tokens tests,`schema.snapshot.json` the schema test); more than 150 selected test files run the whole suite |
| e2e (Chromium only on PRs)                                                                                                                                                                                                                                                                                                                 | the specs reached through the import graph plus the area map: `platform/dnd` to `e2e/tests/dnd`, `platform/sanitize`, `platform/sync`, `platform/telemetry`, `platform/{router,menus,command,command-context,keymap}` to the shell and auth specs, `features/<x>` to `e2e/tests/<x>` plus the two shell smoke specs. Any other source file or `locales/**` runs every spec on Chromium                                                                                                                                                                                                             |
| `e2e/**`                                                                                                                                                                                                                                                                                                                                   | a changed spec runs itself; a changed fixture runs the specs that use it; an unused fixture runs every spec                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `.size-limit.json`, `perf-budget.json`                                                                                                                                                                                                                                                                                                     | build and size budget only (nothing else reads them); no unit or e2e selection change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| **FULL**: `package.json`, `package-lock.json`, vite, vitest, playwright and eslint config, `jsconfig.json`, tooling dotfiles, `.github/**`, `tools/**`, `scripts/**`, `eslint-rules/**`, `public/**`, `testdata/**`, `dev/**`, `index.html`, `src/app/**`, `src/element/**`, `src/main.js`, `src/ui-kit/tokens/**`, `src/ui-kit/styles/**` | everything: all unit tests, every spec in Chromium, Firefox and WebKit, build                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

Firefox and WebKit (`e2e-browsers`) run on full runs only. A full run is a push to `main`, `merge_group`, `workflow_dispatch`, the schedule, and any pull request that is full.

### The fallback rule: when unsure, run everything

FULL happens for: a path no rule maps (a new top-level directory or root file), no changed files, a path with unusual characters, an import the scanner cannot resolve or a computed `import()` inside `src/` (the graph would be incomplete), any error of the selector (it never fails the job), an unknown `CI_IMPACT_MODE`, and a failed `select` job (the gates compare with `'false'`, so an empty output runs the suite). A new unmapped path costs time, never coverage. Add a rule with a test in `tools/ci/impact/` when a path should be selective.

### Why `dev/` is not scanned

`dev/` holds the manual host demo (`vite --mode dev` opens `dev/host-demo.html`). No unit test or Playwright spec loads it, and it reaches the app only through `src/main.js`, which is FULL. A change to `dev/**` is FULL, and a `src` change needs no mapping to `dev/`. `guard.test.js` fails if `dev/` gains other `src` imports or a test starts using it; add `dev` to `SCANNED` in `rules.mjs` then.

### Tests that read files by path

The import graph cannot see a test that reads a file with `fs`. Such a test must be selected explicitly: add the files it reads to `PATH_TESTS` in `tools/ci/impact/rules.mjs`, or list the test in `FS_ALLOWLIST` with the reason (for example it only reads FULL paths or temporary files). `tools/ci/impact/guard.test.js` scans every test for `readFileSync`, `readdirSync`, `existsSync`, `import.meta.glob` and similar, and fails when a test is in neither place.

### Required check names stay stable

Every job always exists. When its suite is not selected, its first step prints "skipped by impact selection" and the job ends green, so branch protection and the merge queue never wait for a missing check. If you add a suite, keep that shape: a job without a job-level `if`, with the steps gated by `env.RUN != 'false'`.

### Force a full run

- Label `ci:full` on the PR (the workflow also triggers on `labeled` and `unlabeled`).
- `[ci full]` (any case) in the PR title or in a commit message of the PR. Editing a PR title does not re-run CI: the `pull_request` trigger has no `edited` type, so a title token only counts at the next run. Push a commit or use the `ci:full` label (which re-runs).
- Run `ci` with `workflow_dispatch` on the branch.
- Touch a shared file from the table.

Use it when a change reaches further than the import graph shows: a test that reads a file by path, a script, configuration read through the environment.

### Scheduled full pipeline (report-only)

`ci.yml` runs on `schedule: "0 3,18 * * *"`: 03:00 and 18:00 UTC, so two full runs a day and never more than 15 hours between two (cron cannot express an exact 15 hour cadence; the gaps are 15 and 9 hours). The scheduled run has its own concurrency group, so a push to `main` does not cancel it.

`full-scheduled.yml` runs when `ci` finishes (`workflow_run`, scheduled runs on `main` only) and reads the newest finished scheduled run:

- red: opens or updates ONE issue titled `Scheduled full pipeline failing` (label `scheduled-full`, created if missing) with the failing jobs, the run URL and the commits since the last green scheduled run (the suspects). It updates in place and comments only when the failing run changes;
- green again: comments and closes the issue.

It never gates a merge, does not run on pull requests, and uses only `GITHUB_TOKEN` with `issues: write, contents: read, actions: read`. Dry run: `workflow_dispatch` on `full-scheduled` (default `dry_run: true`), or `GITHUB_REPOSITORY=<owner/repo> DRY_RUN=1 tools/ci/scheduled-report.sh`. `tools/ci/scheduled-report-selftest.sh` tests the logic against a fake `gh`.

### Flaky-test mitigations stay

`playwright.config.js` keeps one worker and one retry on CI, and the specs keep their own waits. Selection never changes them. If a selected spec is flaky, fix the spec; do not add a skip.
