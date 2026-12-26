import { describe, expect, it } from 'vitest';
import { createKeymap } from './keymap.js';
import {
  parseShortcutImport,
  resolveSavedOverrides,
  validSavedSequence,
} from './saved-overrides.js';

/** @type {import('./conflicts.js').KeyAction[]} */
const actions = [
  { id: 'a', keys: ['g i'], scope: 'global' },
  { id: 'b', keys: ['s'], scope: 'issue' },
  { id: 'c', keys: ['x'], scope: 'list' },
];
const platform = /** @type {const} */ ('win');

describe('saved shortcut overrides', () => {
  it('converts strings, preserves explicit unbinding and leaves untouched defaults', () => {
    const result = resolveSavedOverrides(actions, {
      platform,
      bindings: { a: 'Mod+Shift+y', b: null },
    });
    expect(result).toEqual({ overrides: { a: ['Mod+Shift+y'], b: null }, ignored: [] });
    const keymap = createKeymap({ platform });
    keymap.define(actions);
    keymap.setOverrides(result.overrides);
    expect(keymap.keysOf('a')).toEqual(['Mod+Shift+y']);
    expect(keymap.keysOf('b')).toEqual([]);
    expect(keymap.keysOf('c')).toEqual(['x']);
    keymap.dispose();
  });

  it('ignores same-sequence and chord-prefix conflicts with overlapping scopes', () => {
    const result = resolveSavedOverrides(actions, { platform, bindings: { a: 's', c: 'g' } });
    expect(result.overrides).toEqual({});
    expect(result.ignored.sort()).toEqual(['a', 'c']);
  });

  it('keeps identical keys in non-overlapping scopes', () => {
    const result = resolveSavedOverrides(actions, { platform, bindings: { b: 'x' } });
    expect(result).toEqual({ overrides: { b: ['x'] }, ignored: [] });
  });

  it('accepts a valid atomic swap but ignores conflicting saved overrides', () => {
    expect(
      resolveSavedOverrides(actions, { platform, bindings: { a: 's', b: 'g i' } }).ignored,
    ).toEqual([]);
    const result = resolveSavedOverrides(actions, { platform, bindings: { a: 'q', b: 'q' } });
    expect(result.overrides).toEqual({});
    expect(result.ignored.sort()).toEqual(['a', 'b']);
  });

  it('rechecks after restoring defaults, including conflicts introduced by another ignored override', () => {
    const changed = [
      { id: 'a', keys: ['z'] },
      { id: 'b', keys: ['w'] },
      { id: 'c', keys: ['s'] },
    ];
    const result = resolveSavedOverrides(changed, {
      platform,
      bindings: { a: 'g i', b: 's', c: 'g' },
    });
    expect(result.overrides).toEqual({});
    expect(result.ignored.sort()).toEqual(['a', 'b', 'c']);
  });

  it('ignores unknown and invalid saved entries without mutating the source', () => {
    const bindings = { missing: 'q', a: 'not-a-key', b: null };
    const result = resolveSavedOverrides(actions, { platform, bindings });
    expect(result.overrides).toEqual({ b: null });
    expect(result.ignored.sort()).toEqual(['a', 'missing']);
    expect(bindings).toEqual({ missing: 'q', a: 'not-a-key', b: null });
  });
});

describe('shortcut import validation', () => {
  it('accepts real chords and unbound keys in the documented v1 shape', () => {
    const json = JSON.stringify({ v: 1, bindings: { a: 'Mod+Shift+k g', b: null } });
    expect(parseShortcutImport(json, actions, platform)).toEqual({
      ok: true,
      value: { v: 1, bindings: { a: 'Mod+Shift+k g', b: null } },
    });
  });

  it('rejects unknown actions, malformed keys, wrong shapes and oversized input atomically', () => {
    for (const value of [
      '{',
      JSON.stringify({ v: 1, bindings: { a: 'q', unknown: 'x' } }),
      JSON.stringify({ v: 1, bindings: { a: 'q', b: 'Mod+' } }),
      JSON.stringify({ v: 1, bindings: { a: 's' } }),
      JSON.stringify({ v: 2, bindings: {} }),
      JSON.stringify({ v: 1, bindings: [] }),
      JSON.stringify({ v: 1, bindings: {}, extra: true }),
      ' '.repeat(65_537),
    ])
      expect(parseShortcutImport(value, actions, platform)).toEqual({ ok: false });
  });

  it('accepts named keys and rejects empty, unknown and excessively long sequences', () => {
    expect(validSavedSequence('Mod+Enter', platform)).toBe(true);
    expect(validSavedSequence('g i', platform)).toBe(true);
    expect(validSavedSequence('q x y z a', platform)).toBe(true);
    for (const value of ['', ' x', 'banana', 'Shift+', 'x'.repeat(129)]) {
      expect(validSavedSequence(value, platform)).toBe(false);
    }
  });
});
