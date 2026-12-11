// @ts-check
// Overrides (event, label, token), the mode, and the reports (outputs, job summary).
import { fullPlan } from './rules.mjs';
import { selectPlan } from './select.mjs';

/** @typedef {import('./rules.mjs').Plan} Plan */

const MODES = ['select', 'shadow', 'full'];

/**
 * The computed plan: events other than pull_request, the label `ci:full` and the token `[ci full]` run everything.
 * @param {{event: string, labels?: string, title?: string, messages?: string, files: string[], changed: string[], read: (p: string) => string}} i
 * @returns {Plan}
 */
function computePlan(i) {
  if (i.event !== 'pull_request') return fullPlan(`event \`${i.event}\` always runs everything`);
  const labels = (i.labels ?? '').split(',').map((s) => s.trim());
  if (labels.includes('ci:full')) return fullPlan('label `ci:full`');
  if (/\[ci full\]/i.test(`${i.title ?? ''}\n${i.messages ?? ''}`)) {
    return fullPlan('token `[ci full]` in the title or a commit message');
  }
  return selectPlan(i);
}

/**
 * Computed plan, then the mode: only `select` enforces it; shadow, full and anything else run everything.
 * @param {Parameters<typeof computePlan>[0] & {mode?: string}} i
 * @returns {{computed: Plan, effective: Plan, mode: string}}
 */
export function decide(i) {
  const computed = computePlan(i);
  const mode = MODES.includes(i.mode ?? '') ? /** @type {string} */ (i.mode) : '';
  if (mode === 'select') return { computed, effective: computed, mode };
  if (mode === 'shadow') {
    return {
      computed,
      effective: fullPlan('mode shadow: running everything, the computed plan is only reported'),
      mode,
    };
  }
  if (mode === 'full')
    return { computed, effective: fullPlan('mode full: running everything'), mode };
  return {
    computed,
    effective: fullPlan(
      `mode \`${i.mode ?? ''}\` is not shadow, select or full: running everything`,
    ),
    mode: 'full',
  };
}

/** @param {Plan} p */
export function outputsOf(p) {
  const b = (/** @type {boolean} */ v) => String(v);
  return {
    full: b(p.full),
    run_unit: b(p.runUnit),
    run_e2e_smoke: b(p.runE2eSmoke),
    run_e2e_browsers: b(p.runE2eBrowsers),
    run_build: b(p.runBuild),
    unit_scope: p.unitScope,
    e2e_specs: p.e2eSpecs,
  };
}

const count = (/** @type {string} */ s, /** @type {string} */ w) =>
  s === 'all' ? `all ${w}s` : `${s.split(' ').length} ${w} files`;

/** @param {Plan} p */
const table = (p) =>
  [
    '| Suite | Plan |',
    '|---|---|',
    '| lint and typecheck | run |',
    `| build and size budget | ${p.runBuild ? 'run' : 'SKIPPED'} |`,
    `| unit | ${p.runUnit ? count(p.unitScope, 'test') : 'SKIPPED'} |`,
    `| e2e Chromium | ${p.runE2eSmoke ? count(p.e2eSpecs, 'spec') : 'SKIPPED'} |`,
    `| e2e Firefox and WebKit | ${p.runE2eBrowsers ? 'run' : 'SKIPPED'} |`,
  ].join('\n');

/**
 * The job summary: the computed plan, why, and the plan the jobs really follow.
 * @param {{computed: Plan, effective: Plan, mode: string}} d @param {string} event @param {string[]} changed
 */
export function markdown(d, event, changed) {
  const first = changed
    .slice(0, 8)
    .map((f) => `\`${f}\``)
    .join(', ');
  let effective = '**Effective plan: the computed plan above.**';
  if (d.effective.full) {
    effective = d.computed.full
      ? '**Effective plan: everything runs.**'
      : `**Effective plan: everything runs (${d.effective.reasons[0]}).**`;
  }
  return (
    [
      `### Test selection (event \`${event}\`, mode \`${d.mode}\`)`,
      '',
      `**Computed plan: ${d.computed.full ? 'FULL run' : 'selective run'}**`,
      '',
      table(d.computed),
      '',
      'Why:',
      '',
      ...d.computed.reasons.map((r) => `- ${r}`),
      '',
      effective,
      '',
      `Changed files: ${changed.length}${changed.length ? ` (first: ${first})` : ''}`,
      '',
      'Force a full run: label `ci:full`, or `[ci full]` in the title or a commit message. Mode comes from the repo variable `CI_IMPACT_MODE` (shadow, select, full; anything else runs everything).',
    ].join('\n') + '\n'
  );
}
