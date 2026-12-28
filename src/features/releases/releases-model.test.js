import { describe, expect, it } from 'vitest';
import {
  errorText,
  filterVersions,
  isFiltered,
  NO_FILTERS,
  progressOf,
  scopeLabel,
} from './releases-model.js';

const v = (
  /** @type {string} */ name,
  /** @type {string} */ state,
  /** @type {any} */ more = {},
) => ({
  id: name,
  name,
  state,
  scope_type: 'workspace',
  created_at: '',
  updated_at: '',
  version: 1,
  ...more,
});
const t = (/** @type {string} */ k) => k;

describe('releases model', () => {
  const rows = /** @type {any[]} */ ([
    v('B', 'planned', { release_date: '2027-01-01' }),
    v('A', 'released', { release_date: '2027-03-01' }),
    v('C', 'archived'),
    v('D', 'planned'),
  ]);

  it('hides archived by default, filters by state and name, newest date first', () => {
    expect(filterVersions(rows, NO_FILTERS).map((x) => x.name)).toEqual(['A', 'B', 'D']);
    expect(filterVersions(rows, { q: '', state: 'all' })).toHaveLength(4);
    expect(filterVersions(rows, { q: '', state: 'archived' }).map((x) => x.name)).toEqual(['C']);
    expect(filterVersions(rows, { q: ' b ', state: 'all' }).map((x) => x.name)).toEqual(['B']);
    expect(isFiltered(NO_FILTERS)).toBe(false);
    expect(isFiltered({ q: 'x', state: 'active' })).toBe(true);
  });

  it('progress uses progress_pct, else the done share, clamped', () => {
    expect(progressOf(/** @type {any} */ (v('a', 'planned', { progress_pct: 40.4 })))).toBe(40);
    expect(progressOf(/** @type {any} */ (v('a', 'planned', { progress_pct: 140 })))).toBe(100);
    expect(
      progressOf(/** @type {any} */ (v('a', 'planned', { issue_count: 4, done_count: 1 }))),
    ).toBe(25);
    expect(progressOf(/** @type {any} */ (v('a', 'planned')))).toBe(0);
  });

  it('names the scope and maps API errors', () => {
    const teams = [{ id: 'tm', name: 'Engineering' }];
    expect(
      scopeLabel(
        t,
        /** @type {any} */ (v('a', 'planned', { scope_type: 'team', team_id: 'tm' })),
        teams,
      ),
    ).toBe('Engineering');
    expect(scopeLabel(t, /** @type {any} */ (v('a', 'planned')), teams)).toBe(
      'releases.scope.workspace.label',
    );
    expect(errorText(t, { code: 'version_name_taken' })).toBe('releases.error.name_taken.body');
    expect(errorText(t, { code: 'release_published' })).toBe('releases.error.published.body');
    expect(errorText(t, { status: 403 })).toBe('releases.error.forbidden.body');
    expect(errorText(t, {})).toBe('releases.error.generic.body');
  });
});
