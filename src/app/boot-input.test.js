import { describe, expect, it, vi } from 'vitest';
import { queryCommands } from '@/platform/command/query.js';
import { defineFeature } from '@/platform/features/defineFeature.js';

vi.mock('./boot-services.js', () => ({
  features: [],
  emit: vi.fn(),
  createAppRouter: vi.fn(),
  createAppStore: vi.fn(),
}));
const { createAppInput } = await import('./boot-input.js');

const feature = (/** @type {string} */ id, /** @type {string} */ chord) =>
  defineFeature({
    id,
    commands: [{ id: `${id}.go`, labelKey: `${id}.command.go.label`, run: () => {} }],
    shortcuts: [{ id: `${id}.go`, chord }],
  });

/** @param {any[]} features */
const make = (features) => {
  const onConflict = vi.fn();
  const input = createAppInput({ features, navigate: vi.fn(), can: () => true, onConflict });
  return { input, onConflict };
};

describe('createAppInput', () => {
  it('registers the core shortcut and every feature shortcut, with no conflicts', () => {
    const { input, onConflict } = make([feature('alpha', 'g a'), feature('beta', 'g b')]);
    expect(input.keymap.actions().map((a) => a.id)).toEqual([
      'app.command_menu',
      'app.shortcut_help',
      'nav.settings',
      'workspace.switch',
      'alpha.go',
      'beta.go',
    ]);
    expect(onConflict).not.toHaveBeenCalled();
  });

  it('runs a feature command from its shortcut', () => {
    const run = vi.fn();
    const f = defineFeature({
      id: 'gamma',
      commands: [{ id: 'gamma.go', labelKey: 'gamma.command.go.label', run }],
      shortcuts: [{ id: 'gamma.go', chord: 'g g' }],
    });
    const { input } = make([f]);
    const press = (/** @type {string} */ key) =>
      input.keymap.handle(
        /** @type {any} */ ({
          key,
          code: '',
          composedPath: () => [],
          preventDefault() {},
          stopPropagation() {},
        }),
      );
    press('g');
    press('g');
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('reports a clash with the core shortcut instead of throwing', () => {
    const { onConflict } = make([feature('alpha', 'Mod+k')]);
    expect(onConflict).toHaveBeenCalledWith(expect.stringContaining('app.command_menu'));
  });

  it('keeps working when two features clash among themselves', () => {
    const { input, onConflict } = make([feature('alpha', 'g a'), feature('beta', 'g a')]);
    expect(onConflict).toHaveBeenCalledWith(expect.stringContaining('alpha.go'));
    expect(input.keymap.actions()).toHaveLength(6);
  });

  it('drops a shortcut whose id is already taken', () => {
    const { input, onConflict } = make([feature('alpha', 'g a')]);
    input.setFeatures([feature('alpha', 'g a'), feature('alpha', 'g z')]);
    expect(onConflict).toHaveBeenCalledWith(expect.stringContaining('duplicate shortcut id'));
    expect(input.keymap.actions()).toHaveLength(5);
  });

  it('setFeatures swaps commands and shortcuts, dispose removes them', () => {
    const { input } = make([feature('alpha', 'g a')]);
    input.setFeatures([feature('beta', 'g b')]);
    expect(input.keymap.actions().map((a) => a.id)).toEqual([
      'app.command_menu',
      'app.shortcut_help',
      'nav.settings',
      'workspace.switch',
      'beta.go',
    ]);
    const ctx = /** @type {any} */ ({
      t: (/** @type {string} */ k) => k,
      can: () => true,
      entitled: () => true,
    });
    expect(queryCommands(input.commands, '', ctx).items.map((i) => i.id)).toEqual(['beta.go']);
    input.dispose();
    expect(input.keymap.actions()).toEqual([]);
  });
});
