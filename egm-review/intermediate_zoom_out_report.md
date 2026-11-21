# Stage 8: Intermediate Zoom Out report

Reviewer: `egm-zoom-out` (fresh session). Target: `egm-review/ui_review_target.md`. Context passed: `zoom_out_report.md` (Stage 5), `comprehension_report.md` (Stage 6), `critic_report.md` (Stage 7). No design file has been edited since Stage 5.

Coverage limit: the reviewer read the persona, standard, target index and the three prior reports only. It did not re-read the design files under `set/` or the mock source, so design-file line numbers below are inherited from the earlier reports and were not re-checked. Reuse and mock claims carry the earlier limits (no `grep`, partial reads, files outside the set unchecked).

## Altitude picture after Stages 6 and 7

The first zoom out found the root problem clear and the scope wrong. The new stages confirm the scope problem. They also show that the document set is not usable as a spec, because it contradicts itself and does not map pages onto the engine. A flat list of about 35 contradictions plus about 25 new Majors invites one fix pass that adds text. That would deepen the problem the first report named: layered amendments and overlapping sources of truth.

## Findings

### Z1. [Blocker] Critic D-1-1 (add "alternatives considered") confirms A1/A10, but the fix as written adds scope
Scope: critic D-1-1, D-1-2a, D-1-3, S-1-B2; ADR-012 whole; F26 section 14.
- Confirms the first report. D-1-1 says the roughly 47-unit local-first engine was "Accepted by direction" with no alternatives. That backs A1 and A11 and gives them a better root cause. The set never states typical workspace size; the engine is sized for 50k-100k issues.
- New severity: raise the sync-architecture question to the top finding. A1, A2, A10, A13 and B2 depend on it.
- Simplicity risk in the proposed fix: alternatives sections in two ADRs, a set-level problem statement, goals and metrics, and a Risks section in each primary doc add a large amount of prose, and prose is not the gap.
- Recommendation: add one short set-level page (customer-size assumption, success metrics for latency and 60 fps, and the decision "local-first, yes or no, and at what scope"). Put a bounded comparison in ADR-012 against two or three named options (server-driven lists with HTTP caching; an off-the-shelf sync layer). Do not copy the full feature-spec-standard section list into every file. If the comparison favours a smaller launch slice, A1's launch-slice cut follows directly.

### Z2. [Major] D-1-32 to D-1-39 (sync correctness and security) mostly strengthen the case to defer, not to build more
Scope: D-1-32 to D-1-39; F26:134-135, 139, 157, 429, 457, 465, 721, 1173; R-F26-2.
- Each finding is a hazard created by speculative machinery: client-derived tiers and coverage (D-1-32); bootstrap cost at 100k (D-1-33); wipe-and-rebootstrap on every schema bump (D-1-34); a +/-24 h UUIDv7 window (D-1-35); plaintext IndexedDB in a host origin (D-1-36); Safari eviction (D-1-37); last-writer-wins replay (D-1-38); the inline fallback (D-1-39).
- Proposed fixes that would add complexity: optional host key encryption and embedded idle wipe (D-1-36); staggering and jitter for re-bootstrap (D-1-34); UUID re-mint and server remap (D-1-35); reserved-headroom mutations database (B3); size-aware crash ladder (B4); SharedWorker engine (B2); second guest rollup series (B6). Each protects a feature that is outside the launch slice.
- Recommendation: take the cheap, structural fixes: gate local-authoritative lists on server coverage or force `partial` until F17-U31 lands (D-1-32); state a threat model in one paragraph (D-1-36); fail creates clearly after offline longer than the window (D-1-35). Treat the rest as consequences of a larger launch slice and defer them with the engine scope. Downgrade B2, B3, B4 and B6 from the first report to "later, only if the engine ships at full scope".

### Z3. [Major] The Stage 6/7 contradiction list should be resolved by deletion and single ownership, not by 35 separate edits
Scope: comprehension findings 1-9, 12, 14, 17; critic cross-file table.
- The critic table repeats comprehension findings and A3/A6, and adds rows: bootstrap concurrency, p95 freshness, embedded offline, routes, `staff` vs `internal`, "10 properties" vs nine.
- Confirms A3, A6, A14. One owner per rule, other files link, superseded text is deleted. Many contradictions disappear once the duplicated restatements go. First-load budget, worker size, density and breakpoints should each live in one table.
- The critic's "mark 5.10, 4.1, 4.2 provisional until U46" is a patch. Resolve the `<dialog>` question with the U46 spike, or pick Floating UI as the mock did, and delete the loser.
- px vs rem (Comprehension Blocker 2, D-1-5) is real. First-report B5 already proposed an answer (`em` tokens anchored on `.dq-root`). Pick one rule; this is a one-line decision, not a design effort.

### Z4. [Major] D-1-31: page specs and the engine contract describe different systems
Scope: D-1-31; comprehension 10; issue-list:49-50, 56; inbox:25, 31; planning:41-42; customers-support:34, 40; F26:91-96.
- The first report treated this as stale wording ("say 'via the sync store'"). Stages 6 and 7 show a missing mapping layer: no page declares entities, indexes, mutations or fallbacks, and F26:94 requires it.
- Risk in the proposed fix: a per-page "Data access" section across 23 specs adds a detail-heavy template to documents that already lack states, i18n and analytics.
- Recommendation: specify the mapping once, as a table in F26 or a small shared doc (page, entities, mutations, fallback), and have page specs reference it. Decide first whether launch pages need the local engine at all (Z1). If the launch slice is server-driven lists, most of D-1-31 vanishes.

### Z5. [Major] Template non-conformance (S-1-M1, D-1-28) and status labels add paperwork, not design value
Scope: S-1-M1, S-1-M2, D-1-25; 13-ui-pages-inventory:3.
- Applying the 12-section template to every spec, including analytics and i18n key lists, adds detail before behaviour is settled (see A17).
- Recommendation: fix the inventory table and status labels (the mechanical part of A15 and S-1-B1). Generate the inventory from the mock's `inventory.js` (about 100 routes vs about 26 inventory rows). Relax the template to what a builder needs: layout, states, actions, data; defer analytics and i18n keys to build time. The mock-inventory check ("pages without specs") is a better completeness test than template conformance.

### Z6. [Major] D-1-3/D-1-4: the set depends on files it does not include
Scope: D-1-4; comprehension 18-22; the "not in the set" lists in all three reports.
- Confirms the first report's coverage gap and A10. Budgets, API contract, data model, F17 and F07 live outside the set; spike codes, feature numbers and requirement codes are used as authority without definition. The set cannot be judged as a standalone spec, and a fix pass cannot make it one without pulling in outside material.
- Recommendation: do not expand the set to absorb those files. Add a short glossary and a "depends on" table naming each external doc and the specific value it owns. Keep quoted values that may drift (the budgets) in one place. Do not expand every code (X1, D4, ...) inline.

### Z7. [Major] The mock-evidence role: S-1-M11 changes the basis for A8 and the Stage 5 summary
Scope: S-1-M11, D-1-15/16/44; target index lines 67-72.
- Contradicts part of the first report, whose summary said "rebase the design on the mock". Stage 7 shows the mock diverges on the engine and embed contract: light DOM by default; `outbox.js` is a replay list, not the specified queue; `realtime/policy.js` defaults push on; `DraqenApp.jsx` lacks the `api-url`, `tokenProvider` and `mode` API; first load 154.9-160.8 KB without the sync engine.
- Recommendation: narrow A8 and the summary. Rebase on the mock for components, templates, realtime router shape and keyboard behaviour. Do not rebase it for sync, embed, or the budget claim. The mock's size already threatens the 180 KB cap, which strengthens A9. The target index should state this evidence limit, as the critic suggested.

### Z8. [Major] Contrast failures (D-1-40) are real but the fix is mechanical
Scope: D-1-40; design-system:132, 153, 191, 201, 396.
- Default colours fail the doc's own 3:1 and 4.5:1 rules. The ratios are the reviewer's own calculation, and the mock has already diverged (`danger-9 #D13438`).
- Recommendation: do not hand-fix values in prose. Generate the palette and run `contrast-pairs.json` in CI, or take the mock's corrected values. Remove hex tables from the design doc (also helps A4).

### Z9. [Nit/Major] Style and markup findings (S-1-M3/M4, Y-1-1 to Y-1-11) should be batched at the end
Scope: S-1-M3, S-1-M4, Y-1-5, Y-1-6.
- Do these after the structural deletions in Z3: many broken tables and duplicate section numbers sit in text the deletions will remove. Fix the 6.9 numbering and unescaped `|` cells once, last. Y-1-1 (drop "Linear-class" framing for measures) is correct and cheap. Y-1-5 (review-process text left in the spec) belongs in the Z3 deletions.

### Z10. [Nit] D-1-43 (embedded URL and deep links) is a real gap; keep it small
Scope: D-1-43; reviews.md:48; issue-create.md:13; F26:532, 901.
- `/s/`, `/tv/`, `/r/`, `/new` and `?filter=` behaviour in embedded mode is undefined.
- Recommendation: cut scope before specifying it. TV, share-link, public-KB and portal pages are already unspecced and are candidates for "later". Spec only what the embedded launch needs: the `route` channel and a short deep-link rule.

## Does the set still address the root problem at the right altitude?

- Root problem: a Linear-class, embeddable UI that feels instant. Clear and still correct.
- Altitude, confirmed: the set mixes that goal with an unbounded engine program and implementation-level text. Stages 6 and 7 add self-contradiction and a missing mapping between pages and engine.
- Altitude, new risk: the Stage 7 fix list is long and mostly additive. Applied literally it would grow the set.

## Recommended order of work

1. Decide scope (Z1, Z2): write the set-level assumptions, the bounded sync-alternatives comparison and the launch slice (embedded, modest local scope, poll-only). Defer engine hardening that only protects out-of-slice features.
2. Single ownership, delete superseded text (Z3, A3, A6, A14): settle px vs rem and `<dialog>` vs Floating UI; keep each number in one table.
3. Add the page-to-engine mapping once (Z4).
4. Regenerate the inventory and fix status labels (Z5).
5. Keep the mock's role as evidence (Z7); generate tokens and the contrast table (Z8).
6. Markup, style and glossary fixes last (Z6, Z9, Z10).

## First-report items whose severity or recommendation changes

- A1, A10, A13: now depend on the Z1 decision. Raise A1 from "cut F26" to "decide whether the engine ships at full scope".
- B2, B3, B4, B6: downgrade to "later" (Z2).
- A8: narrow "rebase on the mock" (Z7).
- A3: raise from stale-text cleanup to a missing mapping layer (Z4).
