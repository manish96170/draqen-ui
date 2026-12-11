// @ts-check
import { describe, expect, it } from 'vitest';
import { decide, outputsOf } from './decide.mjs';
import { files, read } from './fixture.mjs';
import { fullPlan } from './rules.mjs';

describe('decide: events, overrides and modes', () => {
  const base = { files, changed: ['src/platform/dnd/util.js'], read };
  it.each(['push', 'merge_group', 'workflow_dispatch', 'schedule'])(
    '%s always runs everything, even in select mode',
    (event) => {
      const d = decide({ ...base, event, mode: 'select' });
      expect(d.computed.full).toBe(true);
      expect(d.effective).toMatchObject({
        full: true,
        runE2eBrowsers: true,
        unitScope: 'all',
        e2eSpecs: 'all',
      });
    },
  );

  it('label ci:full and tokens force FULL on a pull request', () => {
    expect(
      decide({ ...base, event: 'pull_request', mode: 'select', labels: 'bug, ci:full' }).effective
        .full,
    ).toBe(true);
    expect(
      decide({ ...base, event: 'pull_request', mode: 'select', title: 'fix: x [CI FULL]' })
        .effective.full,
    ).toBe(true);
    expect(
      decide({ ...base, event: 'pull_request', mode: 'select', messages: 'a\n\n[ci full]' })
        .effective.full,
    ).toBe(true);
    expect(
      decide({ ...base, event: 'pull_request', mode: 'select', labels: 'ci:fullish' }).effective
        .full,
    ).toBe(false);
  });

  it('select enforces the computed plan on a pull request', () => {
    const d = decide({ ...base, event: 'pull_request', mode: 'select' });
    expect(d.effective).toEqual(d.computed);
    expect(d.effective.full).toBe(false);
    expect(d.effective.runE2eBrowsers).toBe(false);
  });

  it('shadow computes the plan but runs everything', () => {
    const d = decide({ ...base, event: 'pull_request', mode: 'shadow' });
    expect(d.computed.full).toBe(false);
    expect(d.effective.full).toBe(true);
  });

  it.each(['full', '', undefined, 'selekt', 'SELECT'])('mode %j runs everything', (mode) => {
    const d = decide({ ...base, event: 'pull_request', mode });
    expect(d.effective.full).toBe(true);
  });
});

describe('outputs', () => {
  it('has the documented keys', () => {
    expect(Object.keys(outputsOf(fullPlan('x'))).sort()).toEqual([
      'e2e_specs',
      'full',
      'run_build',
      'run_e2e_browsers',
      'run_e2e_smoke',
      'run_unit',
      'unit_scope',
    ]);
  });
});
