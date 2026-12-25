// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '@/ui-kit/test/axe.js';
import { click, press } from '@/ui-kit/test/overlay.testkit.jsx';
import { mountPrefs, wait } from './prefs.testkit.jsx';

const q = (/** @type {ParentNode} */ s, /** @type {string} */ sel) =>
  /** @type {HTMLElement | null} */ (s.querySelector(sel));
const radio = (/** @type {ParentNode} */ s, /** @type {string} */ label) =>
  /** @type {HTMLInputElement} */ (
    [...s.querySelectorAll('input[type=radio]')].find(
      (r) => r.closest('label')?.textContent === label,
    )
  );
async function ready(/** @type {Parameters<typeof mountPrefs>[0]} */ o = {}) {
  const m = await mountPrefs(o);
  await vi.waitFor(() => expect(m.scope.textContent).not.toBe(''));
  await wait(30);
  return m;
}

describe('PreferencesPage', () => {
  it('shows the eight sections as tabs and opens Appearance by default', async () => {
    const { scope } = await ready();
    const tabs = [...scope.querySelectorAll('[role=tab]')];
    expect(tabs.map((t) => t.textContent)).toHaveLength(8);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(scope.textContent).toContain('Appearance and regional');
    expect(scope.querySelector('h1')?.textContent).toBe('Preferences');
    await vi.waitFor(() => expect(scope.textContent).toContain('Theme'));
  });

  it('applies a choice at once and saves it; announces Saved once in a polite status region', async () => {
    const { scope, client, mem } = await ready();
    await vi.waitFor(() => expect(radio(scope, 'Dark')).toBeTruthy());
    click(radio(scope, 'Dark'));
    await wait(30);
    expect(client.getSnapshot().effective.theme).toBe('dark');
    expect(mem.state.values.theme).toBe('dark');
    await vi.waitFor(() =>
      expect(q(scope, '.dq-prefs__saved')?.textContent).toBe('Saved (this session only)'),
    );
  });

  it('a locked setting is disabled and says why in words with an icon, not colour only', async () => {
    const { scope } = await ready();
    await vi.waitFor(() => expect(radio(scope, 'Compact')).toBeTruthy());
    const compact = radio(scope, 'Compact');
    expect(compact.disabled).toBe(true);
    expect(radio(scope, 'Comfortable').disabled).toBe(true);
    const note = q(scope, '.dq-prefs__lock');
    expect(note?.textContent).toContain('Managed by your administrator');
    expect(note?.querySelector('svg')).not.toBeNull();
    const field = compact.closest('.dq-field');
    expect(field?.querySelector('.dq-field__hint')?.contains(note)).toBe(true);
  });

  it('a failed save rolls back, keeps the page usable and shows one error with Try again', async () => {
    const m = await ready();
    await vi.waitFor(() => expect(radio(m.scope, 'Dark')).toBeTruthy());
    const failing = () =>
      Promise.reject(Object.assign(new Error('down'), { status: 500, code: 'server_error' }));
    m.mem.save = failing;
    click(radio(m.scope, 'Dark'));
    await wait(40);
    expect(m.client.getSnapshot().effective.theme).toBe('system');
    expect(radio(m.scope, 'Match my device').checked).toBe(true);
    const toast = [...m.layer.querySelectorAll('[role=alert]')].find((e) =>
      e.textContent?.includes('Could not save'),
    );
    expect(toast).toBeTruthy();
    expect(toast?.textContent).toContain('Try again');
  });

  it('keyboard: arrows move the tabs and open the next section; a not-built section says so', async () => {
    const { scope, router } = await ready();
    const first = /** @type {HTMLElement} */ (q(scope, '[role=tab]'));
    act(() => first.focus());
    press('ArrowRight');
    await wait(20);
    expect(router.getState().path).toBe('/preferences/notifications');
    expect(scope.textContent).toContain('Coming soon');
    expect(q(scope, '[role=tab][aria-selected=true]')?.textContent).toBe('Notifications');
  });

  it('an unknown section falls back to Appearance', async () => {
    const { scope } = await ready({ path: '/preferences/nonsense' });
    await vi.waitFor(() => expect(scope.textContent).toContain('Theme'));
  });

  it('works inside a shadow root (embedded mode) and has no axe violations', async () => {
    const { scope } = await ready({ shadow: true });
    await vi.waitFor(() => expect(scope.textContent).toContain('Theme'));
    expect(scope.querySelector('[role=tablist]')).not.toBeNull();
    expect(await axeViolations(/** @type {any} */ (scope.firstElementChild))).toEqual([]);
  });

  it('shows an error state when the prefs cannot be loaded', async () => {
    const down = {
      load: () => Promise.reject(new Error('x')),
      save: () => Promise.reject(new Error('x')),
    };
    const { scope } = await ready({ adapter: down });
    expect(scope.textContent).toContain('Preferences are unavailable');
    expect(scope.querySelector('[role=alert]')).not.toBeNull();
  });

  it('shows a skeleton, not a crash, while the prefs client does not exist yet', async () => {
    const m = await mountPrefs({ late: true });
    await wait(30);
    expect(m.scope.querySelector('.dq-skeleton')).not.toBeNull();
    expect(m.scope.querySelector('[role=tablist]')).toBeNull();
    await m.provide();
    await vi.waitFor(() => expect(m.scope.querySelector('[role=tablist]')).not.toBeNull());
  });

  it('says plainly that the memory adapter keeps preferences for this session only', async () => {
    const { scope } = await ready();
    expect(scope.textContent).toContain('this session only');
    expect(q(scope, '.dq-banner')).not.toBeNull();
  });

  it('announces consecutive saves again (the live region is cleared in between)', async () => {
    const { scope } = await ready();
    await vi.waitFor(() => expect(radio(scope, 'Dark')).toBeTruthy());
    const status = () => q(scope, '.dq-prefs__saved')?.textContent;
    click(radio(scope, 'Dark'));
    await vi.waitFor(() => expect(status()).toBe('Saved (this session only)'));
    /** @type {string[]} */ const seen = [];
    const mo = new MutationObserver(() => seen.push(status() ?? ''));
    mo.observe(/** @type {Node} */ (q(scope, '.dq-prefs__saved')), {
      childList: true,
      characterData: true,
      subtree: true,
    });
    click(radio(scope, 'Light'));
    await vi.waitFor(() => expect(seen).toContain(''));
    await vi.waitFor(() => expect(status()).toBe('Saved (this session only)'));
    mo.disconnect();
    expect(seen).toContain('');
  });

  it('offers only languages whose catalogues are shipped', async () => {
    const { languageOptions } = await import('./languages.js');
    expect(languageOptions(['en'], false).map((o) => o.id)).toEqual(['en']);
    expect(languageOptions(['en', 'fr', 'en-XA'], false).map((o) => o.id)).toEqual(['en', 'fr']);
    expect(languageOptions(['en', 'en-XA'], true).map((o) => o.id)).toEqual(['en', 'en-XA']);
    const shipped = await import('./languages.js');
    expect(shipped.shippedLanguages().map((o) => o.id)).toEqual(['en']);
  });
});
