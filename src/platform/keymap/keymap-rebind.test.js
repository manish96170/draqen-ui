import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createKeymap } from './keymap.js';

/** Fake keydown: `target` becomes composedPath()[0] like a real event inside a shadow root. */
const key = (/** @type {Record<string, unknown>} */ init, target = document.body) =>
  /** @type {any} */ ({
    code: '',
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
    composedPath: () => [target],
    target,
    ...init,
  });

/** @param {Partial<import('./keymap.js').Keymap> | Record<string, unknown>} [opts] */
const make = (opts = {}) => {
  const km = createKeymap({ platform: 'win', ...opts });
  km.define([
    { id: 'nav.inbox', keys: ['g i'], scope: 'global' },
    { id: 'nav.mine', keys: ['g m'], scope: 'global' },
    { id: 'app.menu', keys: ['Mod+k'], scope: 'global', allowInEditor: true, overDialog: true },
    { id: 'list.status', keys: ['s'], scope: 'list' },
    { id: 'issue.status', keys: ['s'], scope: 'issue' },
    { id: 'editor.bold', keys: ['Mod+b'], scope: 'editor', allowInEditor: true },
    { id: 'dlg.close', keys: ['Escape'], scope: 'dialog', allowInEditor: true },
  ]);
  return km;
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('definitions, rebinding and conflicts', () => {
  it('rejects a duplicate action id and a malformed chord', () => {
    const km = make();
    expect(() => km.define([{ id: 'nav.inbox', keys: ['x'] }])).toThrow(/duplicate/);
    expect(() => km.define([{ id: 'bad', keys: ['Mod+'] }])).toThrow(/invalid/);
    expect(km.actions().some((a) => a.id === 'bad')).toBe(false);
  });
  it('removing a definition removes its bindings', () => {
    const km = createKeymap({ platform: 'win' });
    const off = km.define([{ id: 'a', keys: ['q'] }]);
    const fn = vi.fn();
    km.bind('a', fn);
    off();
    expect(km.handle(key({ key: 'q' }))).toBe(false);
  });
  it('reports conflicts on the current and on every platform', () => {
    const km = make();
    expect(km.conflicts()).toEqual([]);
    km.define([{ id: 'dupe', keys: ['g i'], scope: 'global' }]);
    expect(km.conflicts()).toHaveLength(1);
    expect(km.allConflicts()).toHaveLength(3);
  });
  it('rebind moves a key, refuses a clash and swaps on request', () => {
    const km = make();
    const fn = vi.fn();
    km.bind('nav.inbox', fn);
    expect(km.rebind('nav.inbox', ['g x'])).toEqual({ ok: true });
    expect(km.keysOf('nav.inbox')).toEqual(['g x']);
    km.handle(key({ key: 'g' }));
    km.handle(key({ key: 'x' }));
    expect(fn).toHaveBeenCalledTimes(1);
    const refused = km.rebind('nav.inbox', ['g m']);
    expect(refused.ok).toBe(false);
    expect(km.keysOf('nav.inbox')).toEqual(['g x']);
    expect(km.rebind('nav.inbox', ['g m'], { swap: true })).toEqual({ ok: true });
    expect(km.keysOf('nav.mine')).toEqual([]);
    expect(() => km.rebind('nope', ['x'])).toThrow(/unknown/);
  });
  it('null unbinds and resetBindings restores the defaults', () => {
    const km = make();
    km.rebind('nav.inbox', null);
    expect(km.keysOf('nav.inbox')).toEqual([]);
    expect(km.labelsOf('nav.inbox')).toEqual([]);
    km.resetBindings();
    expect(km.keysOf('nav.inbox')).toEqual(['g i']);
    km.setOverrides({ 'nav.inbox': ['q'] });
    expect(km.labelsOf('nav.inbox')).toEqual(['Q']);
  });
  it('disableSingleKey hides bare-key bindings but keeps modified ones', () => {
    const km = make({ disableSingleKey: true });
    const s = vi.fn();
    const menu = vi.fn();
    km.bind('list.status', s);
    km.bind('app.menu', menu);
    km.enterScope('list');
    expect(km.handle(key({ key: 's' }))).toBe(false);
    expect(km.handle(key({ key: 'k', ctrlKey: true }))).toBe(true);
    km.setDisableSingleKey(false);
    expect(km.handle(key({ key: 's' }))).toBe(true);
  });
  it('per-platform binding arrays pick the right keys', () => {
    const defs = [{ id: 'p', keys: { mac: ['Alt+x'], default: ['Shift+x'] } }];
    const mac = createKeymap({ platform: 'mac' });
    const win = createKeymap({ platform: 'win' });
    mac.define(defs);
    win.define(defs);
    expect(mac.labelsOf('p')).toEqual(['\u2325X']);
    expect(win.labelsOf('p')).toEqual(['Shift+X']);
  });
});
