import { describe, expect, it } from 'vitest';
import { DraqenError } from '@/platform';
import {
  dayOf,
  errorText,
  groupCycles,
  progressOf,
  startOfDay,
  teamIdOf,
  teamsOf,
} from './cycles-model.js';

const c = (
  /** @type {number} */ number,
  /** @type {string} */ state,
  /** @type {any} */ counters = {},
) => /** @type {any} */ ({ id: `c${number}`, number, state, counters });

describe('cycles model', () => {
  it('groups by state in a fixed order, newest first, upcoming soonest first, and drops empty groups', () => {
    const g = groupCycles([
      c(1, 'completed'),
      c(2, 'completed'),
      c(5, 'upcoming'),
      c(4, 'upcoming'),
      c(3, 'current'),
    ]);
    expect(g.map((x) => x.state)).toEqual(['current', 'upcoming', 'completed']);
    expect(g[1].items.map((x) => x.number)).toEqual([4, 5]);
    expect(g[2].items.map((x) => x.number)).toEqual([2, 1]);
  });

  it('progress is completed over scope, 0 without scope', () => {
    expect(progressOf(c(1, 'current', { scope_count: 8, completed_count: 2 }))).toBe(25);
    expect(progressOf(c(1, 'current', {}))).toBe(0);
  });

  it('resolves a team key case-insensitively, accepts a uuid, and finds teams in the navigation', () => {
    const teams = teamsOf({ sections: [{ teams: [{ id: 't1', key: 'ENG', name: 'Eng' }] }, {}] });
    expect(teamIdOf('eng', teams)).toBe('t1');
    expect(teamIdOf('nope', teams)).toBeNull();
    expect(teamIdOf('2b1f4a3c-0000-4000-8000-000000000001', teams)).toBe(
      '2b1f4a3c-0000-4000-8000-000000000001',
    );
    expect(teamsOf(null)).toEqual([]);
  });

  it('date helpers', () => {
    expect(startOfDay('2026-12-01')).toBe('2026-12-01T00:00:00Z');
    expect(dayOf('2026-12-01T10:00:00Z')).toBe('2026-12-01');
  });

  it('maps the contract error codes to catalogue text', () => {
    const t = (/** @type {string} */ k) => k;
    const e = (/** @type {number} */ status, /** @type {string} */ code) =>
      new DraqenError({ code, status });
    expect(errorText(t, e(409, 'cycle_overlap'))).toBe('cycles.error.overlap.body');
    expect(errorText(t, e(409, 'cycles_disabled'))).toBe('cycles.error.disabled.body');
    expect(errorText(t, e(409, 'cycle_started'))).toBe('cycles.error.started.body');
    expect(errorText(t, e(409, 'cycle_has_issues'))).toBe('cycles.error.has_issues.body');
    expect(errorText(t, e(409, 'conflict'))).toBe('cycles.error.conflict.body');
    expect(errorText(t, e(403, 'forbidden'))).toBe('cycles.error.forbidden.body');
    expect(errorText(t, e(500, 'server_error'))).toBe('cycles.error.generic.body');
  });
});
