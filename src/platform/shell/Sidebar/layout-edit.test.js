import { describe, expect, it, vi } from 'vitest';
import { moveInSection, resetLayout, setItemHidden } from './layout-edit.js';
import { createLayoutStore } from './layout-store.js';
import { resolveSidebar } from './resolve.js';
import { toSidebarNav } from './to-sidebar-nav.js';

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

describe('review findings', () => {
  const two = {
    items: { personal: [{ id: 'a' }, { id: 'b' }], workspace: [{ id: 'c' }, { id: 'd' }] },
  };
  const res = (/** @type {any} */ l, /** @type {any} */ d = null) => resolveSidebar(two, d, l);

  it('editing an unedited section keeps the section order', () => {
    const s = res(null).sections[1];
    for (const next of [moveInSection(null, s, 'd', 0), setItemHidden(null, s, 'd', true)])
      expect(res(next).sections.map((x) => x.id)).toEqual(['personal', 'workspace']);
  });

  it('a locked team cannot be reordered by the user', () => {
    const nav = {
      items: {
        teams: [
          { id: 't1', children: [] },
          { id: 't2', children: [] },
        ],
      },
    };
    const out = resolveSidebar(
      nav,
      { locked: ['t1'] },
      { sidebar: { sections: [{ id: 'teams', order: ['t2', 't1'] }] } },
    );
    expect(out.sections[0].teams.map((t) => t.id)).toEqual(['t1', 't2']);
  });

  it('a hidden section stays visible while it holds a locked item', () => {
    const out = resolveSidebar(
      two,
      { locked: ['c'] },
      { sidebar: { sections: [{ id: 'workspace', hidden: true }] } },
    );
    expect(out.sections.find((s) => s.id === 'workspace')?.hidden).toBe(false);
  });

  it('the bridge passes the nav default layout and locks', () => {
    const sb = toSidebarNav(
      /** @type {any} */ ({
        groups: [{ group: 'g', items: [{ id: 'x', locked: true }] }],
        layoutDefault: { locked: ['y'] },
      }),
    );
    expect(sb.layout_default).toEqual({ locked: ['y'] });
    expect(sb.items.g[0].locked).toBe(true);
  });
});

describe('layout store saves', () => {
  it('a failure of an older save does not drop a newer edit', async () => {
    vi.useFakeTimers();
    /** @type {Array<(ok: boolean) => void>} */
    const gates = [];
    const set = vi.fn(
      () =>
        new Promise((res, rej) => gates.push((ok) => (ok ? res(undefined) : rej(new Error('x'))))),
    );
    const store = createLayoutStore({ get: () => null, set }, { delay: 10 });
    store.set({ v: 1 });
    await vi.advanceTimersByTimeAsync(10);
    store.set({ v: 1, sidebar: { collapsed: true } });
    await vi.advanceTimersByTimeAsync(10);
    expect(set).toHaveBeenCalledTimes(1);
    gates[0](false);
    await vi.advanceTimersByTimeAsync(10);
    expect(store.get()).toEqual({ v: 1, sidebar: { collapsed: true } });
    expect(set).toHaveBeenCalledTimes(2);
    gates[1](true);
    await vi.advanceTimersByTimeAsync(10);
    expect(store.get()).toEqual({ v: 1, sidebar: { collapsed: true } });
    vi.useRealTimers();
  });
});
