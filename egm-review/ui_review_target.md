# Draqen UI design set: review target

This file is the review entry point for the Draqen UI design. The design is
spread over many files. This file states the scope and links to every file in
it. Reviewers must read the linked files; the design itself lives there.

Root of all linked files: `<DRAQEN_ROOT>/draqen-ui/egm-review/set` (a copy of the originals under <DRAQEN_ROOT>).

## Scope

The review covers whether the UI design is complete, consistent across files,
and clear enough that a reader with no prior context can understand and build
it. Areas of interest:

- Page specs against the page inventory (missing pages, pages without specs).
- Design system rules (components, tokens, Shadow DOM) against what the page
  specs and the mock use.
- Keyboard shortcuts against the page specs.
- Two decisions: UI embedding (ADR 003) and local-first sync (ADR 012), and
  whether the page specs and feature design follow them.
- The working mock, as evidence of what the specs describe.

## Page inventory

- [UI pages inventory](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/13-ui-pages-inventory.md)

## Page specs (docs/ui)

- [Shell](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/shell.md)
- [Issue list](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/issue-list.md)
- [Issue detail](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/issue-detail.md)
- [Issue create](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/issue-create.md)
- [Inbox](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/inbox.md)
- [Views, search, home](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/views-search-home.md)
- [Planning](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/planning.md)
- [Customers and support](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/customers-support.md)
- [Dashboards](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/dashboards.md)
- [Knowledge and docs](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/knowledge-docs.md)
- [Reviews](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/reviews.md)
- [Preferences](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/preferences.md)
- [Responsive and PWA](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/responsive-pwa.md)
- [Admin overview](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/admin.md)
- [Admin access](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/admin-access.md)
- [Admin automation](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/admin-automation.md)
- [Admin data](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/admin-data.md)
- [Admin fields](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/admin-fields.md)
- [Admin integrations](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/admin-integrations.md)
- [Admin SLA](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/admin-sla.md)
- [Admin teams](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/admin-teams.md)
- [Admin workflow](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/admin-workflow.md)
- [Admin workspace](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/ui/admin-workspace.md)

## Design system and shortcuts

- [Design system](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/design-system.md)
- [Keyboard shortcuts](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/08-keyboard-shortcuts.md)

## Feature design (UI sections)

- [F26 UI shell and sync engine](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/features/F26-ui-shell-sync-engine.md)

## Decisions

- [ADR 003: UI embedding](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/adr/003-ui-embedding.md)
- [ADR 012: UI sync engine](<DRAQEN_ROOT>/draqen-ui/egm-review/set/docs/adr/012-ui-sync-engine.md)

## Working mock (evidence, not a spec)

- [Mock README](<DRAQEN_ROOT>/draqen-ui/egm-review/set/draqen-mock-ui/README.md)
- [Mock components](<DRAQEN_ROOT>/draqen-ui/egm-review/set/draqen-mock-ui/COMPONENTS.md)
- [Mock modern web audit](<DRAQEN_ROOT>/draqen-ui/egm-review/set/draqen-mock-ui/MODERN-WEB-AUDIT.md)
- Source folder: `<DRAQEN_ROOT>/draqen-ui/egm-review/set/draqen-mock-ui/src` (pages in `src/pages`, shortcuts in `src/keymap/shortcuts.js`, shell in `src/shell`, tokens in `src/tokens`, UI kit in `src/ui-kit`, sync in `src/store` and `src/mock-api`).
