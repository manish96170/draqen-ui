// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { click } from '@/ui-kit/test/overlay.testkit.jsx';
import { bindPrefs } from '../prefs-apply.js';
import { createMemoryPrefsAdapter } from '../prefs-adapters.js';
import { isValidPref } from '../prefs-model.js';
import { mountPrefs, wait } from './prefs.testkit.jsx';

const labelled = (/** @type {ParentNode} */ root, /** @type {string} */ label) =>
  /** @type {HTMLInputElement} */ (
    [...root.querySelectorAll('label')]
      .find((x) => x.textContent?.trim() === label)
      ?.querySelector('input')
  );

describe('slice 2 persistence and application', () => {
  it('saves and applies each accessibility setting', async () => {
    const m = await mountPrefs({ path: '/preferences/accessibility', shadow: true });
    await wait(50);
    await vi.waitFor(() => expect(labelled(m.scope, 'Reduce motion')).toBeTruthy());
    const root = document.createElement('div');
    const theme = { set: vi.fn() };
    const binding = bindPrefs({
      client: m.client,
      rootEl: root,
      theme,
      i18n: /** @type {any} */ ({ setFormat() {}, setLocale() {} }),
      host: () => ({ theme: null, density: null }),
    });
    for (const [label, key] of [
      ['Reduce motion', 'reduce_motion'],
      ['High contrast', 'high_contrast'],
      ['Larger click targets', 'larger_targets'],
    ]) {
      click(labelled(m.scope, label));
      await wait(25);
      expect(m.mem.state.values[key]).toBe(true);
    }
    expect(root.getAttribute('data-motion')).toBe('reduce');
    expect(root.style.getPropertyValue('--dq-hit-min')).toBe('44px');
    expect(theme.set).toHaveBeenLastCalledWith('high-contrast');
    binding.dispose();
  });

  it('persists behaviour and translation controls without inventing live feature effects', async () => {
    const b = await mountPrefs({ path: '/preferences/behaviour' });
    await wait(50);
    await vi.waitFor(() => expect(labelled(b.scope, 'My issues')).toBeTruthy());
    for (const [label, key, value] of [
      ['My issues', 'default_home', 'my_issues'],
      ['Assign to me when I create', 'auto_assign_on_create', true],
      ['Assign to me when I start', 'auto_assign_on_start', true],
      ['Enter', 'comment_submit_key', 'enter'],
      ['Convert emoticons to emoji', 'emoji_conversion', true],
      ['Open links in the same tab', 'open_links_same_tab', true],
    ]) {
      click(labelled(b.scope, /** @type {string} */ (label)));
      await wait(25);
      expect(b.mem.state.values[/** @type {string} */ (key)]).toBe(value);
    }
    const tr = await mountPrefs({ path: '/preferences/translation' });
    await wait(50);
    await vi.waitFor(() => expect(labelled(tr.scope, 'Automatically')).toBeTruthy());
    click(labelled(tr.scope, 'Automatically'));
    click(labelled(tr.scope, 'Show original text by default'));
    await wait(30);
    expect(tr.mem.state.values.translate_mode).toBe('auto');
    expect(tr.mem.state.values.show_original).toBe(true);
    expect(isValidPref('translate_to', 'fr')).toBe(true);
    click(/** @type {Element} */ (tr.scope.querySelector('.dq-select__trigger')));
    await wait(25);
    const french = [...tr.layer.querySelectorAll('[role=option]')].find((o) =>
      o.textContent?.includes('Français'),
    );
    expect(french).toBeTruthy();
    click(/** @type {Element} */ (french));
    await wait(25);
    expect(tr.mem.state.values.translate_to).toBe('fr');
  });

  it('preserves a previously stored target outside the provisional list', async () => {
    const mem = createMemoryPrefsAdapter({ values: { translate_to: 'ja' } });
    const m = await mountPrefs({ path: '/preferences/translation', adapter: mem });
    await wait(50);
    await vi.waitFor(() => expect(m.scope.textContent).toContain('ja'));
    expect(m.client.getSnapshot().values.translate_to).toBe('ja');
    expect(m.scope.textContent).toContain('workspace translation availability is not known');
  });

  it('re-applies an inherited accessibility value after a reset', async () => {
    const mem = createMemoryPrefsAdapter({ defaults: { reduce_motion: true } });
    const m = await mountPrefs({ path: '/preferences/accessibility', adapter: mem });
    const root = document.createElement('div');
    const binding = bindPrefs({
      client: m.client,
      rootEl: root,
      theme: { set() {} },
      i18n: /** @type {any} */ ({ setFormat() {}, setLocale() {} }),
      host: () => ({ theme: null, density: null }),
    });
    expect(root.getAttribute('data-motion')).toBe('reduce');
    await m.client.set({ reduce_motion: false });
    expect(root.getAttribute('data-motion')).toBe('system');
    await m.client.set({ reduce_motion: null });
    expect(mem.state.values.reduce_motion).toBeNull();
    expect(root.getAttribute('data-motion')).toBe('reduce');
    binding.dispose();
  });
});
