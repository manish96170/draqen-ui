# Draqen UI design set: review target (round 2)

This file is the entry point for round 2 of the review. The design is spread over many files; this file states the scope and links every file. Reviewers must read the linked files, since the design lives there.

Round 2 follows edits made after round 1 (stages 5-8 and the gap review). Round 1 reports are in `<DRAQEN_ROOT>/draqen-ui/egm-review/`. Reviewers get no round 1 findings unless a stage passes a prior report explicitly.

Root of all linked files: `<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set` (a copy of the originals under `<DRAQEN_ROOT>`, taken on 2026-11-21).

## Scope

Whether the UI design is complete, consistent across files, and clear enough for a reader with no prior context to understand and build it. Areas:

- The set-level page (launch slice, size assumptions, metrics, spec template) and whether the page specs, feature design and ADRs follow it.
- Page specs against the page inventory.
- Design system rules against what the page specs and the mock use.
- Keyboard shortcuts against the page specs.
- UI embedding (ADR 003) and local-first sync (ADR 012), and whether specs follow them.
- The decision records and resolution notes, and whether the documents reflect them.
- The working mock and the draqen-ui repository scaffold, as evidence only.

## Set-level page

- [UI design set: scope, launch slice, assumptions, spec template](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/README-ui-set.md)

## Page inventory

- [UI pages inventory](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/13-ui-pages-inventory.md)

## Page specs
- [shell](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/shell.md)
- [issue-list](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/issue-list.md)
- [issue-detail](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/issue-detail.md)
- [issue-create](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/issue-create.md)
- [inbox](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/inbox.md)
- [views-search-home](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/views-search-home.md)
- [planning](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/planning.md)
- [customers-support](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/customers-support.md)
- [dashboards](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/dashboards.md)
- [knowledge-docs](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/knowledge-docs.md)
- [reviews](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/reviews.md)
- [preferences](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/preferences.md)
- [responsive-pwa](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/responsive-pwa.md)
- [admin](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/admin.md)
- [admin-access](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/admin-access.md)
- [admin-automation](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/admin-automation.md)
- [admin-data](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/admin-data.md)
- [admin-fields](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/admin-fields.md)
- [admin-integrations](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/admin-integrations.md)
- [admin-sla](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/admin-sla.md)
- [admin-teams](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/admin-teams.md)
- [admin-workflow](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/admin-workflow.md)
- [admin-workspace](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/ui/admin-workspace.md)

## Design system and shortcuts

- [Design system](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/design-system.md)
- [Keyboard shortcuts](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/08-keyboard-shortcuts.md)

## Feature design

- [F26 UI shell and sync engine](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/features/F26-ui-shell-sync-engine.md)
- [F30 archive tiering](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/features/F30-archive-tiering.md)

## Decisions

- [ADR 003: UI embedding](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/adr/003-ui-embedding.md)
- [ADR 012: UI sync engine](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/adr/012-ui-sync-engine.md)
- [ADR 008: authorization](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/adr/008-authorization.md)
- [ADR 010: API style](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/adr/010-api-style.md)
- [Owner decisions answered](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/features/DECISIONS-ANSWERED.md)
- [UI design decisions needed](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/review/DECISIONS-NEEDED.md)
- [UI design resolution](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/review/RESOLUTION.md)
- [Mock to-do list](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/docs/review/MOCK-TODO.md)

## Evidence (not a spec)

- [Mock README](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/draqen-mock-ui/README.md)
- [Mock components](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/draqen-mock-ui/COMPONENTS.md)
- [Mock modern web audit](<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/draqen-mock-ui/MODERN-WEB-AUDIT.md)
- Mock source: `<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/draqen-mock-ui/src`
- draqen-ui repository scaffold: `<DRAQEN_ROOT>/draqen-ui/egm-review/round2/set/draqen-ui` (README.md, CONTRIBUTING.md, package.json, size-limit.json, perf-budget.json, docs/ADR.md, src/)
