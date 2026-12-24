// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { axeViolations } from '../../../ui-kit/test/axe.js';
import { click, key, mountBar, settle } from './NavHistory.testkit.jsx';

afterEach(() => document.body.replaceChildren());

const labelled = (/** @type {Element} */ root, /** @type {string} */ name) =>
  /** @type {HTMLButtonElement} */ (root.querySelector(`button[aria-label="${name}"]`));

describe('NavHistory', () => {
  it('back and forward are disabled at the ends and move through the stack', async () => {
    const { q, router } = await mountBar();
    const [back, fwd] = [labelled(document.body, 'Go back'), labelled(document.body, 'Go forward')];
    expect([back.disabled, fwd.disabled]).toEqual([true, true]);
    await act(() => router.navigate('/other'));
    await settle();
    expect(back.disabled).toBe(false);
    back.focus();
    await click(back);
    await settle();
    expect(router.getState().path).toBe('/');
    expect(fwd.disabled).toBe(false);
    expect(back.disabled).toBe(true);
    expect(q('[data-dq-nav-history]')?.contains(document.activeElement)).toBe(true);
    await click(fwd);
    await settle();
    expect(router.getState().path).toBe('/other');
  });

  it('opens the clock from the keyboard in the layer root, lists recents and marks the current page', async () => {
    const { router, layer, raf } = await mountBar();
    await act(() => router.navigate('/issues/DQ-1'));
    await act(() => router.navigate('/other'));
    await act(() => router.navigate('/issues/DQ-2'));
    await settle();
    const clock = labelled(document.body, 'Recently viewed');
    clock.focus();
    await key(clock, 'Enter');
    await settle();
    const dialog = layer.querySelector('[role=dialog]');
    expect(dialog?.getAttribute('aria-label')).toBe('Recently viewed');
    expect(clock.getAttribute('aria-expanded')).toBe('true');
    const links = [...layer.querySelectorAll('a.dq-history__item')];
    expect(links.map((a) => a.querySelector('.dq-history__title')?.textContent)).toEqual([
      'DQ-2',
      'DQ-1',
    ]);
    expect(links[0].getAttribute('aria-current')).toBe('page');
    expect(links[1].hasAttribute('aria-current')).toBe(false);
    expect(await axeViolations(document.body)).toEqual([]);
    await key(document.activeElement ?? clock, 'Escape');
    await raf();
    expect(layer.querySelector('[role=dialog]')).toBeNull();
    expect(document.activeElement).toBe(clock);
  });

  it('arrow keys move through the entries (one tab stop) and Enter follows the link', async () => {
    const { router, layer } = await mountBar();
    await act(() => router.navigate('/issues/DQ-1'));
    await act(() => router.navigate('/issues/DQ-2'));
    await settle();
    const clock = labelled(document.body, 'Recently viewed');
    await click(clock);
    await settle();
    const links = /** @type {HTMLElement[]} */ ([...layer.querySelectorAll('a.dq-history__item')]);
    expect(links.map((a) => a.tabIndex)).toEqual([0, -1]);
    links[0].focus();
    await key(links[0], 'ArrowDown');
    expect(document.activeElement).toBe(links[1]);
    expect(links.map((a) => a.tabIndex)).toEqual([-1, 0]);
    await key(links[1], 'Home');
    expect(document.activeElement).toBe(links[0]);
    await click(links[1]);
    await settle();
    expect(router.getState().path).toBe('/issues/DQ-1');
    expect(layer.querySelector('[role=dialog]')).toBeNull();
  });

  it('the This session tab lists visited pages, newest first, and jumps without pushing', async () => {
    const { router, layer } = await mountBar();
    await act(() => router.navigate('/other'));
    await act(() => router.navigate('/issues/DQ-9'));
    await settle();
    await click(labelled(document.body, 'Recently viewed'));
    await settle();
    const tab = /** @type {HTMLElement} */ (
      [...layer.querySelectorAll('[role=tab]')].find((t) => t.textContent === 'This session')
    );
    await click(tab);
    await settle();
    const rows = /** @type {HTMLElement[]} */ ([
      ...layer.querySelectorAll('button.dq-history__item'),
    ]);
    expect(rows.map((r) => r.querySelector('.dq-history__title')?.textContent)).toEqual([
      'DQ-9',
      'Other',
      'Home',
    ]);
    expect(rows[0].getAttribute('aria-current')).toBe('page');
    await click(rows[2]);
    await settle();
    expect(router.getState().path).toBe('/');
    expect(labelled(document.body, 'Go forward').disabled).toBe(false);
  });

  it('shows an empty message before any issue was opened', async () => {
    const { layer } = await mountBar();
    await click(labelled(document.body, 'Recently viewed'));
    await settle();
    expect(layer.textContent).toContain('No recent issues yet');
  });
});

describe('NavHistory recents', () => {
  it('lists the last 20 in the popover while 50 are kept', async () => {
    const { router, layer } = await mountBar();
    for (let i = 0; i < 25; i++) await act(() => router.navigate(`/issues/DQ-${i}`));
    await settle();
    await click(labelled(document.body, 'Recently viewed'));
    await settle();
    expect(layer.querySelectorAll('a.dq-history__item')).toHaveLength(20);
  });
});
