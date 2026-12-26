import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { createKeymap } from '@/platform/keymap/keymap.js';
import { axeViolations } from '@/ui-kit/test/axe.js';
import { click, press } from '@/ui-kit/test/overlay.testkit.jsx';
import { createMemoryPrefsAdapter } from '../prefs-adapters.js';
import { bindShortcutPrefs } from '../shortcut-prefs.js';
import { mountPrefs, wait } from './prefs.testkit.jsx';

async function setup(/** @type {any} */ init = {}) {
  const keymap = createKeymap({ platform: 'win' });
  keymap.define([
    { id: 'first', keys: ['Mod+k'], group: 'general' },
    { id: 'second', keys: ['Mod+j'], group: 'navigation' },
  ]);
  const m = await mountPrefs({
    path: '/preferences/shortcuts',
    shadow: true,
    keymap,
    adapter: createMemoryPrefsAdapter(init),
    delay: 0,
  });
  const stop = bindShortcutPrefs(m.client, keymap);
  await vi.waitFor(() =>
    expect(m.scope.querySelector('[aria-label="Record shortcut for first"]')).not.toBeNull(),
  );
  return { ...m, keymap, stop };
}

/** @param {ParentNode} scope @param {string} label */
const button = (scope, label) =>
  /** @type {HTMLButtonElement} */ (scope.querySelector(`[aria-label="${label}"]`));

describe('Shortcuts section', () => {
  it('records real keys in a shadow root, suspends live shortcuts and applies them immediately', async () => {
    const m = await setup();
    const fn = vi.fn();
    m.keymap.bind('first', fn);
    const record = button(m.scope, 'Record shortcut for first');
    click(record);
    expect(m.scope.textContent).toContain('Recording, press the new keys, Escape to cancel');
    press('k', record, { ctrlKey: true, composed: true });
    expect(fn).not.toHaveBeenCalled();
    await wait(1050);
    expect(m.keymap.keysOf('first')).toEqual(['mod+k']);
    expect(/** @type {ShadowRoot} */ (m.scope).activeElement).toBe(record);
    press('k', record, { ctrlKey: true, composed: true });
    expect(fn).toHaveBeenCalledTimes(1);
    m.stop();
  }, 15_000);

  it('Escape cancels recording and leaves the old key intact', async () => {
    const m = await setup();
    const record = button(m.scope, 'Record shortcut for first');
    click(record);
    press('Escape', record, { composed: true });
    expect(m.keymap.keysOf('first')).toEqual(['Mod+k']);
    expect(/** @type {ShadowRoot} */ (m.scope).activeElement).toBe(record);
    expect(m.scope.textContent).not.toContain('Recording, press the new keys');
    m.stop();
  });

  it('ignores IME composition and records a two-step chord', async () => {
    const m = await setup();
    const record = button(m.scope, 'Record shortcut for first');
    click(record);
    press('x', record, { isComposing: true, composed: true });
    press('g', record, { composed: true });
    press('i', record, { composed: true });
    await wait(1050);
    expect(m.keymap.keysOf('first')).toEqual(['g i']);
    m.stop();
  });

  it('names a conflict, swaps the two bindings, then resets one row', async () => {
    const m = await setup();
    const record = button(m.scope, 'Record shortcut for first');
    click(record);
    press('j', record, { ctrlKey: true, composed: true });
    await wait(1050);
    expect(m.scope.textContent).toContain('conflicts with second');
    const swap = [...m.scope.querySelectorAll('button')].find((b) => b.textContent === 'Swap');
    click(/** @type {Element} */ (swap));
    expect(m.keymap.keysOf('first')).toEqual(['mod+j']);
    expect(m.keymap.keysOf('second')).toEqual(['Mod+k']);
    click(button(m.scope, 'Reset shortcut for second'));
    expect(m.keymap.keysOf('second')).toEqual(['Mod+k']); // reset would collide, so it is rejected
    expect(m.scope.textContent).toContain('cannot be applied');
    m.stop();
  });

  it('shows a banner when saved overrides conflict after catalogue changes', async () => {
    const m = await setup({
      values: { shortcut_overrides: { v: 1, bindings: { first: 'Mod+j' } } },
    });
    expect(m.scope.textContent).toContain('have been ignored');
    expect(m.keymap.keysOf('first')).toEqual(['Mod+k']);
    expect(await axeViolations(/** @type {any} */ (m.scope.firstElementChild))).toEqual([]);
    m.stop();
  });

  it('supports search and respects locked overrides', async () => {
    const m = await setup({ locked: ['shortcut_overrides'] });
    expect(button(m.scope, 'Record shortcut for first').disabled).toBe(true);
    const input = /** @type {HTMLInputElement} */ (m.scope.querySelector('input[type=search]'));
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    act(() => {
      setter?.call(input, 'second');
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    });
    expect(button(m.scope, 'Record shortcut for first')).toBeNull();
    expect(button(m.scope, 'Record shortcut for second')).toBeTruthy();
    m.stop();
  });

  it('loads the virtualized list for a large group', async () => {
    const m = await setup();
    act(() => {
      m.keymap.define(
        Array.from({ length: 61 }, (_, i) => ({ id: `virtual.${i}`, keys: [], group: 'general' })),
      );
    });
    await vi.waitFor(() => expect(m.scope.querySelector('.dq-vl[role=list]')).not.toBeNull());
    expect(m.scope.querySelector('.dq-vl[aria-label="General"]')).not.toBeNull();
    m.stop();
  }, 15_000);

  it('rejects an invalid JSON import without applying part of it', async () => {
    const m = await setup();
    const input = /** @type {HTMLInputElement} */ (m.scope.querySelector('input[type=file]'));
    const file = new File(['{}'], 'keys.json', { type: 'application/json' });
    Object.defineProperty(file, 'text', {
      value: async () => JSON.stringify({ v: 1, bindings: { first: 'Mod+x', unknown: 'q' } }),
    });
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    await act(async () => {
      input.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
      await Promise.resolve();
    });
    expect(m.scope.textContent).toContain('Could not import shortcuts');
    expect(m.keymap.keysOf('first')).toEqual(['Mod+k']);
    m.stop();
  });

  it('imports a complete valid map and applies it to the live keymap', async () => {
    const m = await setup();
    const input = /** @type {HTMLInputElement} */ (m.scope.querySelector('input[type=file]'));
    const file = new File(['{}'], 'keys.json', { type: 'application/json' });
    Object.defineProperty(file, 'text', {
      value: async () => JSON.stringify({ v: 1, bindings: { first: 'Mod+x', second: null } }),
    });
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    await act(async () => {
      input.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
      await Promise.resolve();
    });
    expect(m.keymap.keysOf('first')).toEqual(['Mod+x']);
    expect(m.keymap.keysOf('second')).toEqual([]);
    m.stop();
  });

  it('asks before resetting all overrides', async () => {
    const m = await setup({
      values: { shortcut_overrides: { v: 1, bindings: { first: 'Mod+x' } } },
    });
    const reset = [...m.scope.querySelectorAll('button')].find(
      (b) => b.textContent === 'Reset all shortcuts',
    );
    click(/** @type {Element} */ (reset));
    await wait(20);
    expect(m.layer.textContent).toContain('Remove all your shortcut overrides');
    expect(m.keymap.keysOf('first')).toEqual(['Mod+x']);
    const confirm = [...m.layer.querySelectorAll('button')].find(
      (b) => b.textContent === 'Reset all shortcuts',
    );
    click(/** @type {Element} */ (confirm));
    expect(m.keymap.keysOf('first')).toEqual(['Mod+k']);
    m.stop();
  });
});
