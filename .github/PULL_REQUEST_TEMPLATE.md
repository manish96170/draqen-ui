## Work unit

Unit: <!-- e.g. F08-U12 --> Feature doc: <!-- docs/features/F08-*.md --> Refs: <!-- ticket -->

## What and why

<!-- PR title is the squash commit: `type(scope): summary` -->

## Test evidence

<!-- npm test, npm run test:e2e -- <feature>, npm run size; RULE-n -> test names -->

## Definition of done (testing-strategy.md section 23, ADR-012 smoothness rules)

- [ ] All states built and tested: loading, empty, error, forbidden, offline
- [ ] Keyboard path works; shortcuts registered in the feature's `shortcuts.json`; command menu entries
- [ ] axe clean; focus never lost on re-render; `prefers-reduced-motion` respected
- [ ] No hard-coded strings (`npm run check:i18n`); pseudo-locale smoke passes
- [ ] Optimistic mutation with rollback; no spinner for locally available data; interaction < 100 ms
- [ ] Works inside Shadow DOM (no `document.body` portals, no host storage keys)
- [ ] Bundle budget: `npm run size` ok (first load <= 180 KB gz); new dependency > 5 KB gz noted here and in `.size-limit.json`
- [ ] Files within limits (components <= 150 lines, hooks <= 100, one component per file); no cross-feature imports
- [ ] Visual baseline added/updated (reviewer approval label for updates)
- [ ] Mock server/testdata serve new endpoints; feature doc updated if behaviour changed
- [ ] No skipped/loosened tests
