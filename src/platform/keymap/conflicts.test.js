import { describe, expect, it } from 'vitest';
import { findConflicts, planRebind, resolveKeys, sequencesOf } from './conflicts.js';

/** @type {import('./conflicts.js').KeyAction[]} */
const base = [
  { id: 'a.one', keys: ['g i'], scope: 'global' },
  { id: 'a.two', keys: ['g m'], scope: 'global' },
  { id: 'b.list', keys: ['s'], scope: 'list' },
];

describe('resolveKeys and sequencesOf', () => {
  it('picks the platform array, then default, then nothing', () => {
    const keys = { mac: ['Alt+x'], default: ['Mod+x'] };
    expect(resolveKeys(keys, 'mac')).toEqual(['Alt+x']);
    expect(resolveKeys(keys, 'win')).toEqual(['Mod+x']);
    expect(resolveKeys({ mac: ['a'] }, 'linux')).toEqual([]);
    expect(resolveKeys(['q'], 'win')).toEqual(['q']);
  });
  it('overrides replace the shipped keys, null unbinds', () => {
    const a = base[0];
    expect(sequencesOf(a, 'win', { 'a.one': ['x y'] })).toEqual([['x', 'y']]);
    expect(sequencesOf(a, 'win', { 'a.one': null })).toEqual([]);
    expect(sequencesOf(a, 'win', {})).toEqual([['g', 'i']]);
  });
});

describe('findConflicts', () => {
  it('finds none for distinct sequences', () => {
    expect(findConflicts(base, { platform: 'win' })).toEqual([]);
  });
  it('finds the same sequence in one scope', () => {
    const list = [...base, { id: 'c.dupe', keys: ['G I'], scope: 'global' }];
    expect(findConflicts(list, { platform: 'win' })).toEqual([
      { a: 'a.one', b: 'c.dupe', kind: 'same', sequence: 'g i', scope: 'global' },
    ]);
  });
  it('finds a prefix collision: `g` shadows `g i`', () => {
    const list = [...base, { id: 'c.g', keys: ['g'], scope: 'global' }];
    const out = findConflicts(list, { platform: 'win' });
    expect(out.map((c) => [c.a, c.b, c.kind])).toEqual([
      ['a.one', 'c.g', 'prefix'],
      ['a.two', 'c.g', 'prefix'],
    ]);
  });
  it('different scopes do not clash, but global overlaps every scope', () => {
    const issue = { id: 'i.s', keys: ['s'], scope: 'issue' };
    expect(findConflicts([base[2], issue], { platform: 'win' })).toEqual([]);
    const global = { id: 'g.s', keys: ['s'], scope: 'global' };
    expect(findConflicts([base[2], global], { platform: 'win' })).toHaveLength(1);
  });
  it('is platform aware: Mod+K is Cmd+K on macOS and Ctrl+K elsewhere', () => {
    const list = [
      { id: 'x', keys: ['Mod+k'] },
      { id: 'y', keys: { mac: ['Ctrl+k'], default: ['Mod+k'] } },
    ];
    expect(findConflicts(list, { platform: 'mac' })).toEqual([]);
    expect(findConflicts(list, { platform: 'win' })).toHaveLength(1);
  });
  it('`only` keeps conflicts involving one action', () => {
    const list = [
      ...base,
      { id: 'c.dupe', keys: ['g i'], scope: 'global' },
      { id: 'd.dupe', keys: ['s'], scope: 'list' },
    ];
    expect(findConflicts(list, { platform: 'win', only: 'd.dupe' })).toHaveLength(1);
  });
});

describe('planRebind', () => {
  it('accepts a free binding', () => {
    const plan = planRebind(base, {
      platform: 'win',
      overrides: {},
      id: 'a.one',
      keys: ['g z'],
      swap: false,
    });
    expect(plan).toEqual({ ok: true, overrides: { 'a.one': ['g z'] } });
  });
  it('refuses a clash and names the other action, or swaps it out', () => {
    const args = {
      platform: /** @type {const} */ ('win'),
      overrides: {},
      id: 'a.one',
      keys: ['g m'],
    };
    const refused = planRebind(base, { ...args, swap: false });
    expect(refused.ok).toBe(false);
    expect(refused.ok === false && refused.conflicts[0]).toMatchObject({ a: 'a.one', b: 'a.two' });
    const swapped = planRebind(base, { ...args, swap: true });
    expect(swapped).toEqual({ ok: true, overrides: { 'a.one': ['g m'], 'a.two': null } });
  });
});
