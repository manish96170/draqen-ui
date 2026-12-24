import { describe, expect, it, vi } from 'vitest';
import { moveInSection, resetLayout, setItemHidden } from './layout-edit.js';
import { createLayoutStore } from './layout-store.js';
import { resolveSidebar } from './resolve.js';

const nav = { items: { personal: ['inbox', 'my_issues', 'drafts', 'more'].map((id) => ({ id })) } };
const def = { locked: ['inbox'] };
const sectionOf = (/** @type {any} */ layout) => resolveSidebar(nav, def, layout).sections[0];
const ids = (/** @type {any} */ layout) => sectionOf(layout).items.map((i) => i.id);

describe('layout edits', () => {
  it('moves a movable item and writes a complete v1 layout', () => {
    const next = moveInSection(null, sectionOf(null), 'drafts', 0);
    expect(next?.v).toBe(1);
    expect(ids(next)).toEqual(['inbox', 'drafts', 'my_issues', 'more']);
  });

  it('never moves a locked item and never displaces it', () => {
    const layout = moveInSection(null, sectionOf(null), 'inbox', 3);
    expect(layout).toBeNull();
    const next = moveInSection(null, sectionOf(null), 'more', 0);
    expect(ids(next)[0]).toBe('inbox');
  });

  it('hides and shows items, but not locked ones', () => {
    const hidden = setItemHidden(null, sectionOf(null), 'drafts', true);
    expect(sectionOf(hidden).items.find((i) => i.id === 'drafts')?.hidden).toBe(true);
    const shown = setItemHidden(hidden, sectionOf(hidden), 'drafts', false);
    expect(sectionOf(shown).items.some((i) => i.hidden)).toBe(false);
    expect(setItemHidden(null, sectionOf(null), 'inbox', true)).toBeNull();
  });

  it('reset yields null', () => expect(resetLayout()).toBeNull());
});

describe('layout store', () => {
  it('applies at once, saves debounced and rolls back on failure', async () => {
    vi.useFakeTimers();
    let fail = false;
    const set = vi.fn(async () => {
      if (fail) throw new Error('409');
    });
    const onError = vi.fn();
    const store = createLayoutStore({ get: () => null, set }, { delay: 600, onError });
    store.set({ v: 1 });
    store.set({ v: 1, sidebar: {} });
    expect(store.get()).toEqual({ v: 1, sidebar: {} });
    expect(set).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(600);
    expect(set).toHaveBeenCalledTimes(1);
    fail = true;
    store.set({ v: 1, sidebar: { collapsed: true } });
    await vi.advanceTimersByTimeAsync(600);
    expect(store.get()).toEqual({ v: 1, sidebar: {} });
    expect(onError).toHaveBeenCalled();
    vi.useRealTimers();
  });
});
