// @vitest-environment jsdom
import { createElement as h, act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createI18n } from '@/platform/i18n/runtime.js';
import { I18nProvider } from '@/platform/i18n/react.js';
import en from '../../../../locales/en/dnd.json';
import { clampIndex, moveItem, moveNode } from '../moveItem.js';
import { reorderIntent } from '../reorder-intent.js';
import { ReorderLiveRegion } from '../ReorderLiveRegion.jsx';
import { useReorderKeyboard } from '../useReorderKeyboard.js';

/** @type {any} */ (globalThis).IS_REACT_ACT_ENVIRONMENT = true;

const LAYOUT = /** @type {const} */ ({ orientation: 'vertical', rtl: false });
/** @param {string} key @param {Record<string, unknown>} [extra] */
const ev = (key, extra = {}) => ({
  key,
  altKey: false,
  shiftKey: false,
  ctrlKey: false,
  metaKey: false,
  target: null,
  ...extra,
});

describe('moveItem / clampIndex', () => {
  it('moves, clamps and keeps identity when nothing changes', () => {
    const list = ['a', 'b', 'c'];
    expect(moveItem(list, 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moveItem(list, 2, 0)).toEqual(['c', 'a', 'b']);
    expect(moveItem(list, 1, 99)).toEqual(['a', 'c', 'b']);
    expect(moveItem(list, 1, -4)).toEqual(['b', 'a', 'c']);
    expect(moveItem(list, 1, 1)).toBe(list);
    expect(moveItem(list, 7, 0)).toBe(list);
    expect(list).toEqual(['a', 'b', 'c']);
    expect(clampIndex(5, 0)).toBe(0);
  });
});

describe('moveNode', () => {
  /** @returns {{ ul: HTMLElement, items: HTMLElement[] }} */
  function list() {
    const ul = document.createElement('ul');
    const items = ['a', 'b', 'c'].map(() => ul.appendChild(document.createElement('li')));
    items.forEach((li, i) => {
      li.textContent = 'abc'[i];
    });
    return { ul, items };
  }
  /** @param {HTMLElement} ul */
  const text = (ul) => [...ul.children].map((c) => c.textContent).join('');

  it('uses before() / append() when moveBefore is missing', () => {
    const { ul, items } = list();
    moveNode(ul, items[2], items[0]);
    expect(text(ul)).toBe('cab');
    moveNode(ul, items[2], null);
    expect(text(ul)).toBe('abc');
  });

  it('prefers moveBefore() and falls back when it throws', () => {
    const { ul, items } = list();
    const calls = /** @type {unknown[][]} */ ([]);
    /** @type {any} */ (ul).moveBefore = (/** @type {Node} */ n, /** @type {Node | null} */ r) => {
      calls.push([n, r]);
      ul.insertBefore(n, r);
    };
    moveNode(ul, items[0], null);
    expect(calls).toHaveLength(1);
    expect(text(ul)).toBe('bca');
    /** @type {any} */ (ul).moveBefore = () => {
      throw new Error('HierarchyRequestError');
    };
    moveNode(ul, items[0], items[1]);
    expect(text(ul)).toBe('abc');
  });
});

describe('reorderIntent', () => {
  it('maps the lifted and the lift-free keys', () => {
    expect(reorderIntent(ev(' '), false, LAYOUT)).toEqual({ type: 'lift' });
    expect(reorderIntent(ev('ArrowDown'), false, LAYOUT)).toBeNull();
    expect(reorderIntent(ev('ArrowDown'), true, LAYOUT)).toEqual({ type: 'step', delta: 1 });
    expect(reorderIntent(ev('ArrowUp'), true, LAYOUT)).toEqual({ type: 'step', delta: -1 });
    expect(reorderIntent(ev('Home'), true, LAYOUT)).toEqual({ type: 'edge', end: 'start' });
    expect(reorderIntent(ev('End'), true, LAYOUT)).toEqual({ type: 'edge', end: 'end' });
    expect(reorderIntent(ev(' '), true, LAYOUT)).toEqual({ type: 'drop' });
    expect(reorderIntent(ev('Enter'), true, LAYOUT)).toEqual({ type: 'drop' });
    expect(reorderIntent(ev('Escape'), true, LAYOUT)).toEqual({ type: 'cancel' });
    expect(reorderIntent(ev('Escape'), false, LAYOUT)).toBeNull();
  });

  it('handles Alt+Arrow and Alt+Shift+Arrow without a lift', () => {
    expect(reorderIntent(ev('ArrowUp', { altKey: true }), false, LAYOUT)).toEqual({
      type: 'step',
      delta: -1,
    });
    expect(reorderIntent(ev('ArrowDown', { altKey: true, shiftKey: true }), false, LAYOUT)).toEqual(
      {
        type: 'edge',
        end: 'end',
      },
    );
    expect(reorderIntent(ev('ArrowUp', { altKey: true, shiftKey: true }), false, LAYOUT)).toEqual({
      type: 'edge',
      end: 'start',
    });
    expect(reorderIntent(ev('a', { altKey: true }), false, LAYOUT)).toBeNull();
  });

  it('swaps the horizontal arrows in RTL', () => {
    const ltr = { orientation: /** @type {const} */ ('horizontal'), rtl: false };
    const rtl = { ...ltr, rtl: true };
    expect(reorderIntent(ev('ArrowRight'), true, ltr)).toEqual({ type: 'step', delta: 1 });
    expect(reorderIntent(ev('ArrowRight'), true, rtl)).toEqual({ type: 'step', delta: -1 });
    expect(reorderIntent(ev('ArrowDown'), true, ltr)).toBeNull();
  });

  it('ignores IME composition, modifiers and editable targets', () => {
    expect(reorderIntent(ev(' ', { isComposing: true }), false, LAYOUT)).toBeNull();
    expect(reorderIntent(ev('Enter', { keyCode: 229 }), true, LAYOUT)).toBeNull();
    expect(reorderIntent(ev(' ', { ctrlKey: true }), false, LAYOUT)).toBeNull();
    expect(reorderIntent(ev(' ', { metaKey: true }), false, LAYOUT)).toBeNull();
    expect(reorderIntent(ev(' ', { shiftKey: true }), false, LAYOUT)).toBeNull();
    expect(
      reorderIntent(ev(' ', { target: document.createElement('input') }), false, LAYOUT),
    ).toBeNull();
  });
});

const NAMES = /** @type {Record<string, string>} */ ({ a: 'Alpha', b: 'Beta', c: 'Gamma' });

/** @param {{ initial?: string[], onMoved?: (ids: string[]) => void }} p */
function Sample({ initial = ['a', 'b', 'c'], onMoved }) {
  const [ids, setIds] = useState(initial);
  const kit = useReorderKeyboard({
    ids,
    nameOf: (id) => NAMES[id],
    onMove: (_id, to, from) =>
      setIds((cur) => {
        const next = moveItem(cur, from, to);
        onMoved?.([...next]);
        return /** @type {string[]} */ (next);
      }),
  });
  return h(
    'div',
    null,
    h(
      'ul',
      null,
      ids.map((id) =>
        h(
          'li',
          { key: id },
          h('button', { type: 'button', ...kit.itemProps(id), 'data-testid': id }, NAMES[id]),
          h('button', { type: 'button', 'data-testid': `up-${id}`, ...kit.handleProps(id, 'up') }),
        ),
      ),
    ),
    h(ReorderLiveRegion, { message: kit.message }),
  );
}

/** @type {{ root: import('react-dom/client').Root, host: HTMLElement } | null} */
let mounted = null;
afterEach(() => {
  if (mounted) act(() => mounted?.root.unmount());
  mounted?.host.remove();
  mounted = null;
  vi.useRealTimers();
});
beforeEach(() => vi.useFakeTimers());

/** @param {Record<string, unknown>} [props] */
async function mount(props) {
  const i18n = createI18n({ locale: 'en', loaders: async () => en, dev: false });
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => {
    // biome-ignore lint/correctness/noChildrenProp: h() call form passes the provider children as a prop
    root.render(h(I18nProvider, { i18n, children: h(Sample, props) }));
    await i18n.load(['dnd']);
  });
  mounted = { root, host };
  return host;
}

/** @param {HTMLElement} host @param {string} id */
const item = (host, id) => /** @type {HTMLElement} */ (host.querySelector(`[data-testid="${id}"]`));
/** @param {HTMLElement} el @param {string} key @param {KeyboardEventInit} [init] */
const press = (el, key, init) =>
  act(() => {
    el.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
    );
  });
/** @param {HTMLElement} host */
const order = (host) =>
  [...host.querySelectorAll('[data-reorder-id]')]
    .map((n) => /** @type {HTMLElement} */ (n).dataset.reorderId)
    .join('');
/** @param {HTMLElement} host */
const live = (host) => host.querySelector('[role="status"]')?.textContent;

describe('useReorderKeyboard', () => {
  it('lifts, moves, drops, with polite messages and focus on the moved item', async () => {
    const host = await mount();
    item(host, 'a').focus();
    press(item(host, 'a'), ' ');
    expect(live(host)).toBe(
      'Picked up Alpha. Position 1 of 3. Use the arrow keys to move, Space to drop, Escape to cancel.',
    );
    expect(item(host, 'a').hasAttribute('data-lifted')).toBe(true);
    press(item(host, 'a'), 'ArrowDown');
    press(item(host, 'a'), 'ArrowDown');
    expect(order(host)).toBe('bca');
    expect(document.activeElement).toBe(item(host, 'a'));
    expect(live(host)).toContain('Picked up');
    act(() => void vi.advanceTimersByTime(499));
    expect(live(host)).toContain('Picked up');
    act(() => void vi.advanceTimersByTime(2));
    expect(live(host)).toBe('Moved Alpha to position 3 of 3');
    press(item(host, 'a'), ' ');
    expect(live(host)).toBe('Dropped Alpha at position 3 of 3.');
    expect(item(host, 'a').hasAttribute('data-lifted')).toBe(false);
    act(() => void vi.advanceTimersByTime(5001));
    expect(live(host)).toBe('');
  });

  it('cancel restores the origin; Home/End jump; limits are announced', async () => {
    const host = await mount();
    item(host, 'b').focus();
    press(item(host, 'b'), ' ');
    press(item(host, 'b'), 'End');
    expect(order(host)).toBe('acb');
    press(item(host, 'b'), 'End');
    expect(live(host)).toBe('Beta cannot move further. Position 3 of 3.');
    press(item(host, 'b'), 'Home');
    expect(order(host)).toBe('bac');
    press(item(host, 'b'), 'Escape');
    expect(order(host)).toBe('abc');
    expect(live(host)).toBe('Cancelled. Beta is back at position 2 of 3.');
    expect(document.activeElement).toBe(item(host, 'b'));
  });

  it('moves with Alt+Arrow and the handle buttons, without lifting', async () => {
    const seen = /** @type {string[][]} */ ([]);
    const host = await mount({ onMoved: (/** @type {string[]} */ ids) => seen.push(ids) });
    item(host, 'c').focus();
    press(item(host, 'c'), 'ArrowUp', { altKey: true });
    expect(order(host)).toBe('acb');
    press(item(host, 'c'), 'ArrowUp', { altKey: true, shiftKey: true });
    expect(order(host)).toBe('cab');
    press(item(host, 'c'), 'ArrowDown', { altKey: true, shiftKey: true });
    expect(order(host)).toBe('abc');
    act(() => item(host, 'up-b').click());
    expect(order(host)).toBe('bac');
    expect(host.querySelector('[data-testid="up-a"]')?.getAttribute('aria-label')).toBe(
      'Move Alpha up',
    );
    expect(seen).toHaveLength(4);
  });

  it('ignores plain arrows when nothing is lifted and keys typed in fields', async () => {
    const host = await mount();
    press(item(host, 'a'), 'ArrowDown');
    expect(order(host)).toBe('abc');
    const input = document.createElement('input');
    item(host, 'a').append(input);
    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    });
    expect(item(host, 'a').hasAttribute('data-lifted')).toBe(false);
  });

  it('ends the lift when focus leaves the list', async () => {
    const host = await mount();
    item(host, 'a').focus();
    press(item(host, 'a'), ' ');
    act(() => item(host, 'a').blur());
    act(() => void vi.advanceTimersByTime(1));
    expect(item(host, 'a').hasAttribute('data-lifted')).toBe(false);
  });
});
