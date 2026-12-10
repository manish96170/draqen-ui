import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createKeymap, isEditableTarget } from './keymap.js';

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

describe('single keys and scopes', () => {
  it('runs the handler, prevents default and stops propagation', () => {
    const km = make();
    const fn = vi.fn();
    km.bind('app.menu', fn);
    const e = key({ key: 'k', ctrlKey: true });
    expect(km.handle(e)).toBe(true);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(e.preventDefault).toHaveBeenCalled();
    expect(e.stopPropagation).toHaveBeenCalled();
  });
  it('ignores keys with no bound handler', () => {
    const km = make();
    expect(km.handle(key({ key: 'k', ctrlKey: true }))).toBe(false);
  });
  it('a scope binding only fires while its scope is active', () => {
    const km = make();
    const fn = vi.fn();
    km.bind('list.status', fn);
    expect(km.handle(key({ key: 's' }))).toBe(false);
    const leave = km.enterScope('list');
    expect(km.handle(key({ key: 's' }))).toBe(true);
    leave();
    expect(km.handle(key({ key: 's' }))).toBe(false);
    expect(fn).toHaveBeenCalledTimes(1);
  });
  it('the newest scope wins when two scopes bind the same key', () => {
    const km = make();
    const list = vi.fn();
    const issue = vi.fn();
    km.bind('list.status', list);
    km.bind('issue.status', issue);
    km.enterScope('list');
    km.enterScope('issue');
    km.handle(key({ key: 's' }));
    expect(issue).toHaveBeenCalledTimes(1);
    expect(list).not.toHaveBeenCalled();
  });
  it('the most recently bound handler of an action wins', () => {
    const km = make();
    const first = vi.fn();
    const second = vi.fn();
    km.bind('app.menu', first);
    const off = km.bind('app.menu', second);
    km.handle(key({ key: 'k', ctrlKey: true }));
    expect(second).toHaveBeenCalledTimes(1);
    off();
    km.handle(key({ key: 'k', ctrlKey: true }));
    expect(first).toHaveBeenCalledTimes(1);
  });
  it('a handler returning false lets the key reach lower scopes', () => {
    const km = make();
    km.define([{ id: 'g.s', keys: ['s'], scope: 'global' }]);
    const low = vi.fn();
    km.bind('g.s', low);
    km.bind('list.status', () => false);
    km.enterScope('list');
    expect(km.handle(key({ key: 's' }))).toBe(true);
    expect(low).toHaveBeenCalledTimes(1);
  });
  it('a dialog scope blocks lower scopes except actions marked overDialog', () => {
    const km = make();
    const inbox = vi.fn();
    const menu = vi.fn();
    const close = vi.fn();
    km.bind('nav.inbox', inbox);
    km.bind('app.menu', menu);
    km.bind('dlg.close', close);
    km.enterScope('dialog');
    km.handle(key({ key: 'g' }));
    km.handle(key({ key: 'i' }));
    km.handle(key({ key: 'k', ctrlKey: true }));
    km.handle(key({ key: 'Escape' }));
    expect(inbox).not.toHaveBeenCalled();
    expect(menu).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
  });
  it('the editor scope outranks feature scopes', () => {
    const km = make();
    km.define([{ id: 'x.bold', keys: ['Mod+b'], scope: 'list', allowInEditor: true }]);
    const list = vi.fn();
    const editor = vi.fn();
    km.bind('x.bold', list);
    km.bind('editor.bold', editor);
    km.enterScope('editor');
    km.enterScope('list');
    km.handle(key({ key: 'b', ctrlKey: true }));
    expect(editor).toHaveBeenCalledTimes(1);
    expect(list).not.toHaveBeenCalled();
  });
});

describe('text entry and composition', () => {
  it('skips bindings without allowInEditor when typing in a field', () => {
    const km = make();
    const s = vi.fn();
    const menu = vi.fn();
    km.bind('list.status', s);
    km.bind('app.menu', menu);
    km.enterScope('list');
    const input = document.createElement('input');
    expect(km.handle(key({ key: 's' }, input))).toBe(false);
    expect(km.handle(key({ key: 'k', ctrlKey: true }, input))).toBe(true);
    expect(s).not.toHaveBeenCalled();
    expect(menu).toHaveBeenCalledTimes(1);
  });
  it('recognises editable targets', () => {
    const el = (/** @type {string} */ html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      return /** @type {Element} */ (doc.body.firstElementChild);
    };
    expect(isEditableTarget(el('<textarea></textarea>'))).toBe(true);
    expect(isEditableTarget(el('<input type="text">'))).toBe(true);
    expect(isEditableTarget(el('<input type="checkbox">'))).toBe(false);
    expect(isEditableTarget(el('<div role="combobox"></div>'))).toBe(true);
    expect(isEditableTarget(el('<button></button>'))).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
  });
  it('skips events during IME composition', () => {
    const km = make();
    km.bind('app.menu', vi.fn());
    expect(km.handle(key({ key: 'k', ctrlKey: true, isComposing: true }))).toBe(false);
    expect(km.handle(key({ key: 'k', ctrlKey: true, keyCode: 229 }))).toBe(false);
  });
  it('reads the target from composedPath (across a shadow boundary)', () => {
    const km = make();
    const s = vi.fn();
    km.bind('list.status', s);
    km.enterScope('list');
    const host = document.createElement('div');
    const input = document.createElement('input');
    const e = key({ key: 's' }, input);
    e.target = host; // retargeted to the host by the shadow boundary
    expect(km.handle(e)).toBe(false);
  });
});

describe('chords', () => {
  it('completes a two-key sequence', () => {
    const km = make();
    const fn = vi.fn();
    km.bind('nav.inbox', fn);
    expect(km.handle(key({ key: 'g' }))).toBe(true);
    expect(fn).not.toHaveBeenCalled();
    expect(km.getSnapshot().pending?.steps).toEqual(['g']);
    expect(km.handle(key({ key: 'i' }))).toBe(true);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(km.getSnapshot().pending).toBeNull();
  });
  it('shows the hint after 300 ms and lists the completions', () => {
    const km = make();
    km.bind('nav.inbox', vi.fn());
    km.bind('nav.mine', vi.fn());
    km.handle(key({ key: 'g' }));
    expect(km.getSnapshot().pending?.hint).toBe(false);
    vi.advanceTimersByTime(300);
    const pending = km.getSnapshot().pending;
    expect(pending?.hint).toBe(true);
    expect(pending?.completions.map((c) => [c.id, c.labels])).toEqual([
      ['nav.inbox', ['I']],
      ['nav.mine', ['M']],
    ]);
  });
  it('expires after 1000 ms', () => {
    const km = make();
    const fn = vi.fn();
    km.bind('nav.inbox', fn);
    km.handle(key({ key: 'g' }));
    vi.advanceTimersByTime(1001);
    expect(km.getSnapshot().pending).toBeNull();
    km.handle(key({ key: 'i' }));
    expect(fn).not.toHaveBeenCalled();
  });
  it('Escape clears the chord and is not consumed', () => {
    const km = make();
    km.bind('nav.inbox', vi.fn());
    km.handle(key({ key: 'g' }));
    const e = key({ key: 'Escape' });
    expect(km.handle(e)).toBe(false);
    expect(e.preventDefault).not.toHaveBeenCalled();
    expect(km.getSnapshot().pending).toBeNull();
  });
  it('a key that does not continue the chord is handled as a fresh key', () => {
    const km = make();
    const mine = vi.fn();
    km.bind('nav.inbox', vi.fn());
    km.bind('nav.mine', mine);
    km.handle(key({ key: 'g' }));
    km.handle(key({ key: 'x' }));
    expect(km.getSnapshot().pending).toBeNull();
    km.handle(key({ key: 'g' }));
    km.handle(key({ key: 'm' }));
    expect(mine).toHaveBeenCalledTimes(1);
  });
  it('a failed chord key can start another chord', () => {
    const km = make();
    km.define([{ id: 'x.go', keys: ['x y'], scope: 'global' }]);
    const go = vi.fn();
    km.bind('nav.inbox', vi.fn());
    km.bind('x.go', go);
    km.handle(key({ key: 'g' }));
    km.handle(key({ key: 'x' }));
    km.handle(key({ key: 'y' }));
    expect(go).toHaveBeenCalledTimes(1);
  });
  it('supports the Mod+Shift+Space leader followed by a letter', () => {
    const km = make();
    km.define([
      { id: 'ed.check', keys: ['Mod+Shift+Space x'], scope: 'editor', allowInEditor: true },
    ]);
    const fn = vi.fn();
    km.bind('ed.check', fn);
    km.enterScope('editor');
    const input = document.createElement('div');
    input.contentEditable = 'true';
    Object.defineProperty(input, 'isContentEditable', { value: true });
    km.handle(key({ key: ' ', code: 'Space', ctrlKey: true, shiftKey: true }, input));
    km.handle(key({ key: 'x', code: 'KeyX' }, input));
    expect(fn).toHaveBeenCalledTimes(1);
  });
  it('cancelChord and dispose stop the timers', () => {
    const km = make();
    km.bind('nav.inbox', vi.fn());
    km.handle(key({ key: 'g' }));
    km.cancelChord();
    expect(km.getSnapshot().pending).toBeNull();
    km.handle(key({ key: 'g' }));
    km.dispose();
    expect(vi.getTimerCount()).toBe(0);
  });
  it('notifies subscribers and stops after unsubscribe', () => {
    const km = make();
    km.bind('nav.inbox', vi.fn());
    const fn = vi.fn();
    const off = km.subscribe(fn);
    km.handle(key({ key: 'g' }));
    expect(fn).toHaveBeenCalled();
    off();
    fn.mockClear();
    km.cancelChord();
    expect(fn).not.toHaveBeenCalled();
  });
});
