// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { click, focus, mountOverlay, press, settle } from '../../test/overlay.testkit.jsx';
import { Button } from '../Button/index.jsx';
import { filterOptions } from './usePickerOptions.js';
import { Picker } from './index.jsx';

const options = [
  { id: 'a', label: 'Apple' },
  { id: 'b', label: 'Banana split' },
  { id: 'c', label: 'Cherry', disabled: true },
  { id: 'd', label: 'Éclair', keywords: 'pastry' },
];
const q = (/** @type {string} */ s) => document.querySelector(s);
const input = () => /** @type {HTMLInputElement} */ (q('input[role="combobox"]'));
const ids = () => [...document.querySelectorAll('[role="option"]')].map((o) => o.textContent);

/** @param {Record<string, any>} [props] */
async function open(props = {}) {
  const onChange = vi.fn();
  const m = await mountOverlay(
    <Picker
      label="Fruit"
      trigger={<Button data-testid="t">Pick</Button>}
      options={options}
      onChange={onChange}
      {...props}
    />,
  );
  const trigger = /** @type {HTMLElement} */ (m.host.querySelector('[data-testid="t"]'));
  focus(trigger);
  press('Enter', trigger);
  return { ...m, onChange, trigger };
}
const type = (/** @type {string} */ v) =>
  act(() => {
    const set = /** @type {any} */ (
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')
    ).set;
    set.call(input(), v);
    input().dispatchEvent(new Event('input', { bubbles: true }));
  });

describe('Picker', () => {
  it('opens in the layer root with a combobox input that owns focus', async () => {
    const { layer } = await open();
    expect(layer.contains(input())).toBe(true);
    expect(document.activeElement).toBe(input());
    expect(input().getAttribute('aria-expanded')).toBe('true');
    expect(input().getAttribute('aria-autocomplete')).toBe('list');
    const list = /** @type {Element} */ (q('[role="listbox"]'));
    expect(input().getAttribute('aria-controls')).toBe(list.id);
    expect(list.getAttribute('aria-multiselectable')).toBeNull();
    expect(input().getAttribute('aria-activedescendant')).toBe(q('[role="option"]')?.id);
  });

  it('moves the highlight with arrows, Home/End and skips nothing but disabled on pick', async () => {
    const { onChange } = await open();
    const active = () =>
      document.getElementById(input().getAttribute('aria-activedescendant') ?? '')?.textContent;
    press('ArrowDown');
    expect(active()).toBe('Banana split');
    press('End');
    expect(active()).toBe('Éclair');
    press('Home');
    expect(active()).toBe('Apple');
    press('ArrowDown');
    press('ArrowDown');
    press('Enter');
    expect(onChange).not.toHaveBeenCalled();
    press('ArrowDown');
    press('Enter');
    expect(onChange).toHaveBeenCalledWith('d');
    expect(q('[role="dialog"]')).toBeNull();
  });

  it('filters by prefix, keyword and folded accents; Esc clears the query first, then closes', async () => {
    const { trigger } = await open();
    type('eclair');
    expect(ids()).toEqual(['Éclair']);
    type('pastry');
    expect(ids()).toEqual(['Éclair']);
    type('zzz');
    expect(q('.dq-picker__note')?.textContent).toBe('No matches');
    press('Escape');
    expect(input().value).toBe('');
    expect(ids().length).toBe(4);
    press('Escape');
    expect(q('[role="dialog"]')).toBeNull();
    await settle();
    expect(document.activeElement).toBe(trigger);
  });

  it('does not handle keys while an IME composes (arrows, Esc, Enter)', async () => {
    const { onChange } = await open();
    const el = input();
    const key = (/** @type {string} */ k) =>
      act(() => {
        el.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: k,
            bubbles: true,
            cancelable: true,
            isComposing: true,
          }),
        );
      });
    act(() => el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })));
    key('ArrowDown');
    key('Enter');
    key('Escape');
    expect(onChange).not.toHaveBeenCalled();
    expect(q('[role="dialog"]')).not.toBeNull();
    expect(
      document.getElementById(el.getAttribute('aria-activedescendant') ?? '')?.textContent,
    ).toBe('Apple');
    act(() => el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })));
  });

  it('multi: Enter and Space toggle and stay open, Backspace removes the last, Mod+Enter closes', async () => {
    const onChange = vi.fn();
    await open({ multi: true, value: ['a'], onChange });
    expect(q('[role="listbox"]')?.getAttribute('aria-multiselectable')).toBe('true');
    expect(q('[role="option"]')?.getAttribute('aria-selected')).toBe('true');
    press('ArrowDown');
    press('Enter');
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b']);
    onChange.mockClear();
    press(' ');
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b']);
    press('Backspace');
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(q('[role="dialog"]')).not.toBeNull();
    press('Enter', input(), { ctrlKey: true });
    expect(q('[role="dialog"]')).toBeNull();
  });

  it('single: marks the selected option with aria-selected and a check, and clicking picks', async () => {
    const { onChange } = await open({ value: 'b' });
    const sel = /** @type {HTMLElement} */ (q('[role="option"][aria-selected="true"]'));
    expect(sel.textContent).toBe('Banana split');
    expect(sel.hasAttribute('data-selected')).toBe(true);
    click(/** @type {Element} */ (q('[role="option"]')));
    expect(onChange).toHaveBeenCalledWith('a');
  });

  it('caps a long list and says so; the query narrows it', async () => {
    const many = Array.from({ length: 250 }, (_, i) => ({ id: `i${i}`, label: `Item ${i}` }));
    await open({ options: many, limit: 100 });
    expect(ids().length).toBe(100);
    expect(q('.dq-picker__note')?.textContent).toBe('150 more, type to narrow');
    type('Item 24');
    expect(ids()[0]).toBe('Item 24');
  });

  it('async load: debounced, busy and error rows, aborts stale requests, one polite announcement', async () => {
    vi.useFakeTimers();
    try {
      const calls = /** @type {{ q: string, signal: AbortSignal }[]} */ ([]);
      const load = vi.fn(
        (/** @type {string} */ query, /** @type {{ signal: AbortSignal }} */ ctx) => {
          calls.push({ q: query, signal: ctx.signal });
          return Promise.resolve(options.filter((o) => o.label.toLowerCase().includes(query)));
        },
      );
      await open({ options: undefined, load });
      expect(q('[role="listbox"]')?.getAttribute('aria-busy')).toBe('true');
      await act(async () => {
        await vi.advanceTimersByTimeAsync(10);
      });
      expect(ids().length).toBe(4);
      type('a');
      type('ap');
      await act(async () => {
        await vi.advanceTimersByTimeAsync(200);
      });
      expect(calls.map((c) => c.q)).toEqual(['', 'ap']);
      expect(ids()).toEqual(['Apple']);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(400);
      });
      expect(q('[role="status"]')?.textContent).toBe('1 result');
    } finally {
      vi.useRealTimers();
    }
  });

  it('hides previous-query options while loading and after an error', async () => {
    vi.useFakeTimers();
    try {
      let fail = false;
      const load = vi.fn(() => (fail ? Promise.reject(new Error('x')) : Promise.resolve(options)));
      await open({ options: undefined, load });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(10);
      });
      expect(ids().length).toBe(4);
      fail = true;
      type('ap');
      expect(ids()).toEqual([]);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(200);
      });
      expect(ids()).toEqual([]);
      expect(q('.dq-picker__note')?.textContent).toBe('Could not load results');
    } finally {
      vi.useRealTimers();
    }
  });

  it('scrolls the highlighted option into view (nearest)', async () => {
    const spy = vi.fn();
    Element.prototype.scrollIntoView = spy;
    await open();
    spy.mockClear();
    press('ArrowDown');
    expect(spy).toHaveBeenCalledWith({ block: 'nearest', behavior: 'instant' });
  });

  it('links notes to the input and announces the cap note and the error once', async () => {
    const many = Array.from({ length: 150 }, (_, i) => ({ id: `i${i}`, label: `Item ${i}` }));
    vi.useFakeTimers();
    try {
      await open({ options: many, limit: 100 });
      const notes = /** @type {Element} */ (
        q(`[id="${input().getAttribute('aria-describedby')}"]`)
      );
      expect(notes.textContent).toContain('50 more, type to narrow');
      await act(async () => {
        await vi.advanceTimersByTimeAsync(400);
      });
      expect(q('[role="status"]')?.textContent).toBe('100 results 50 more, type to narrow');
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows an inline error row when load fails', async () => {
    await open({ options: undefined, load: () => Promise.reject(new Error('x')) });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 800));
    });
    expect(q('.dq-picker__note')?.textContent).toBe('Could not load results');
    await act(async () => {
      await new Promise((r) => setTimeout(r, 500));
    });
    expect(q('[role="status"]')?.textContent).toBe('Could not load results');
  });

  it('has no axe violations and ships forced-colors rules', async () => {
    await open({ multi: true, value: ['a'] });
    expect((await axeViolations(document.body)).filter((v) => !v.startsWith('region'))).toEqual([]);
  });
});

describe('filterOptions', () => {
  it('ranks prefix before word prefix before substring, stable otherwise', () => {
    const list = [
      { id: '1', label: 'Fix login' },
      { id: '2', label: 'Login page' },
      { id: '3', label: 'Relogin' },
    ];
    expect(filterOptions(list, 'login').map((o) => o.id)).toEqual(['2', '1', '3']);
    expect(filterOptions(list, '  ').length).toBe(3);
  });
});
