import { describe, expect, it } from 'vitest';
import { FIXTURES } from './resolve.testkit.js';
import { resolveSidebar } from './resolve.js';

const flag = (/** @type {any} */ i) => `${i.id}${i.hidden ? '!' : ''}${i.locked ? '*' : ''}`;

function checkTeams(/** @type {any} */ f, /** @type {any[]} */ teams) {
  if (f.expectTeams) expect(teams.map((t) => t.id)).toEqual(f.expectTeams);
  if (f.expectTeamCollapsed)
    expect(teams.filter((t) => t.collapsed).map((t) => t.id)).toEqual(f.expectTeamCollapsed);
  for (const [id, kids] of Object.entries(f.expectTeamChildren ?? {}))
    expect(teams.find((t) => t.id === id)?.children.map(flag)).toEqual(kids);
}

function checkSections(/** @type {any} */ f, /** @type {any} */ out) {
  const ids = (/** @type {string} */ k) =>
    out.sections.filter((/** @type {any} */ s) => s[k]).map((/** @type {any} */ s) => s.id);
  if (f.expectHidden) expect(ids('hidden')).toEqual(f.expectHidden);
  if (f.expectCollapsed) expect(ids('collapsed')).toEqual(f.expectCollapsed);
}

describe('resolveSidebar fixtures', () => {
  it('has 30 fixtures', () => expect(FIXTURES).toHaveLength(30));
  for (const f of FIXTURES) {
    it(f.name, () => {
      const out = resolveSidebar(f.nav, f.def, f.user);
      const by = Object.fromEntries(out.sections.map((/** @type {any} */ s) => [s.id, s]));
      if (f.expect) {
        const got = Object.fromEntries(out.sections.map((s) => [s.id, s.items.map(flag)]));
        expect(got).toEqual(f.expect);
      }
      if (f.expectOrder) expect(out.sections.map((s) => s.id)).toEqual(f.expectOrder);
      checkSections(f, out);
      checkTeams(f, by.teams?.teams ?? []);
    });
  }

  it('does not mutate its inputs', () => {
    const f = FIXTURES[15];
    const before = JSON.stringify(f);
    resolveSidebar(f.nav, f.def, f.user);
    expect(JSON.stringify(f)).toBe(before);
  });
});
