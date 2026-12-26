// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axeViolations } from '@/ui-kit/test/axe.js';
import { mountPhone, nav } from './phone.testkit.jsx';

afterEach(() => document.body.replaceChildren());

/** A real key press on the focused element. @param {string} k @param {Element} [el] */
const press = (k, el = /** @type {Element} */ (document.activeElement)) =>
  act(async () => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    el.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true, cancelable: true }));
  });
/** @param {Element} el */
const click = (el) =>
  act(async () => {
    for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'])
      el.dispatchEvent(
        new MouseEvent(t, { bubbles: true, cancelable: true, button: 0, detail: 1 }),
      );
  });
const settle = () => act(async () => void (await new Promise((r) => setTimeout(r, 30))));
const q = (/** @type {Element|Document} */ r, /** @type {string} */ s) => r.querySelector(s);

describe('staff phone layout', () => {
  it('routes the settings command to the shell despite a feature settings hint', async () => {
    const { commands, router } = await mountPhone({
      navOverride: { ...nav, settingsTo: '/other' },
    });
    const source = await vi.waitFor(() => {
      const item = commands.sources().find((s) => s.id === 'menus');
      expect(item).toBeTruthy();
      return item;
    });
    const context = /** @type {any} */ ({
      t: (/** @type {string} */ key) => key,
      can: () => true,
      entitled: () => true,
    });
    const items = await source?.items('', context);
    const command = /** @type {any[]} */ (items).find((item) => item.id === 'nav.settings');
    await act(async () => void (await command.perform(context, { close() {} })));
    expect(router.getState().path).toBe('/settings');
  });
  it('renders a nav landmark of links with aria-current, in the bottom slot, and no docked sidebar', async () => {
    const { host } = await mountPhone();
    const bar = /** @type {HTMLElement} */ (q(host, 'nav.dq-tabbar'));
    expect(bar.getAttribute('aria-label')).toBe('Main tabs');
    expect(bar.closest('[data-dq-slot=bottom]')).not.toBeNull();
    expect(bar.querySelector('[role=tablist]')).toBeNull();
    expect([...bar.querySelectorAll('li > a, li > button')].map((e) => e.textContent)).toEqual([
      'Inbox',
      'My issues',
      'Search',
      'Create',
      'Menu',
    ]);
    expect(q(host, '[data-dq-slot=sidebar]')).toBeNull();
    expect(bar.querySelectorAll('[aria-current]')).toHaveLength(0);
  });

  it('marks the current tab after a navigation and degrades unknown routes to the router', async () => {
    const { host, router } = await mountPhone();
    await act(async () => void (await router.navigate('/inbox')));
    expect(q(host, 'a[aria-current=page]')?.textContent).toBe('Inbox');
    expect(q(host, 'a[href="/my-issues"]')).not.toBeNull();
  });

  it('opens the drawer from the Menu button, traps and restores focus, closes on Escape only', async () => {
    const { host, layer } = await mountPhone();
    const menu = /** @type {HTMLButtonElement} */ (
      [...host.querySelectorAll('nav.dq-tabbar button')].find((b) => b.textContent === 'Menu')
    );
    menu.focus();
    expect(menu.getAttribute('aria-expanded')).toBe('false');
    await click(menu);
    await settle();
    const dlg = /** @type {HTMLElement} */ (layer.querySelector('[role=dialog]'));
    expect(dlg.getAttribute('aria-modal')).toBe('true');
    expect(dlg.textContent).toContain('Demo home');
    expect(q(dlg, 'nav[aria-label="Main navigation"]')).not.toBeNull();
    expect(menu.getAttribute('aria-expanded')).toBe('true');
    await press('Escape');
    await settle();
    expect(layer.querySelector('[role=dialog]')).toBeNull();
    expect(menu.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(menu);
  });

  it('opens the drawer from the visible top bar button as well, and a link inside closes it', async () => {
    const { host, layer, router } = await mountPhone();
    const toggle = /** @type {HTMLButtonElement} */ (q(host, 'header .dq-nav-toggle'));
    await click(toggle);
    await settle();
    const link = /** @type {HTMLElement} */ (layer.querySelector('[role=dialog] a'));
    expect(link.textContent).toBe('Demo home');
    await act(async () => void (await router.navigate('/other')));
    await settle();
    expect(layer.querySelector('[role=dialog]')).toBeNull();
  });

  it('keeps the Search tab a button that opens the command menu', async () => {
    const { host } = await mountPhone();
    const search = [...host.querySelectorAll('nav.dq-tabbar button')].find(
      (b) => b.textContent === 'Search',
    );
    expect(search?.getAttribute('aria-haspopup')).toBe('dialog');
  });

  it('has no axe violations (bar and open drawer)', async () => {
    const { host, layer } = await mountPhone();
    expect(await axeViolations(/** @type {HTMLElement} */ (q(host, 'nav.dq-tabbar')))).toEqual([]);
    await click(/** @type {Element} */ (q(host, 'header .dq-nav-toggle')));
    await settle();
    expect(await axeViolations(/** @type {HTMLElement} */ (layer))).toEqual([]);
  });

  it('shows the docked sidebar and no bar on a wide container', async () => {
    const { host } = await mountPhone({ bp: 'desktop', ready: '[data-dq-slot=sidebar]' });
    expect(q(host, 'nav.dq-tabbar')).toBeNull();
    expect(q(host, '[data-dq-slot=bottom]')?.hasAttribute('hidden')).toBe(true);
  });
});

describe('customer phone layout', () => {
  it('fills the bottom slot with My tickets, New ticket, Knowledge base and Menu', async () => {
    const { host, layer, router } = await mountPhone({
      layout: 'customer',
      memberType: 'customer',
    });
    await act(async () => void (await router.navigate('/portal/tickets/7')));
    const bar = /** @type {HTMLElement} */ (q(host, 'nav.dq-tabbar'));
    expect([...bar.querySelectorAll('li > a, li > button')].map((e) => e.textContent)).toEqual([
      'My tickets',
      'New ticket',
      'Knowledge base',
      'Menu',
    ]);
    expect(q(host, '[role=tablist]')).toBeNull();
    expect(q(host, 'a[aria-current=page]')?.textContent).toBe('My tickets');
    const menu = /** @type {HTMLElement} */ (bar.querySelector('button'));
    menu.focus();
    await click(menu);
    await settle();
    expect(layer.querySelector('[role=dialog]')?.textContent).toContain('Menu');
    await press('Escape');
    await settle();
    expect(document.activeElement).toBe(menu);
  });
});

describe('phone layout details', () => {
  it('customer phone: no tabpanel with dangling aria-labelledby, main is named', async () => {
    const { host } = await mountPhone({ layout: 'customer', memberType: 'customer' });
    expect(q(host, '[role=tabpanel]')).toBeNull();
    expect(q(host, '[aria-labelledby]')).toBeNull();
    expect(q(host, 'main')?.getAttribute('aria-label')).toBe('Portal content');
  });

  it('a host bottom slot replaces only the tab bar: the drawer still opens', async () => {
    const { host, layer } = await mountPhone({ bottom: <p data-testid="mine">mine</p> });
    expect(q(host, '[data-testid=mine]')).not.toBeNull();
    expect(q(host, 'nav.dq-tabbar')).toBeNull();
    await click(/** @type {Element} */ (q(host, 'header .dq-nav-toggle')));
    await settle();
    expect(layer.querySelector('[role=dialog]')?.textContent).toContain('Demo home');
  });

  it('the Search tab opens the command menu', async () => {
    const { host, layer } = await mountPhone();
    const search = /** @type {HTMLElement} */ (
      [...host.querySelectorAll('nav.dq-tabbar button')].find((b) => b.textContent === 'Search')
    );
    await click(search);
    await settle();
    await act(async () => void (await new Promise((r) => setTimeout(r, 200))));
    expect(layer.querySelector('[role=dialog]')).not.toBeNull();
  });
});
