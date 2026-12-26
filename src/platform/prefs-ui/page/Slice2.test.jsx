// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { click, press } from '@/ui-kit/test/overlay.testkit.jsx';
import { createMemoryPrefsAdapter } from '../prefs-adapters.js';
import { mountPrefs, wait } from './prefs.testkit.jsx';
import { showHidden } from './layout-actions.js';

describe('additional preferences sections', () => {
  it('saves an accessibility switch from within a shadow root', async () => {
    const m = await mountPrefs({ path: '/preferences/accessibility', shadow: true });
    await wait(50);
    await vi.waitFor(() => expect(m.scope.textContent).toContain('Reduce motion'));
    const label = [...m.scope.querySelectorAll('label')].find((e) =>
      e.textContent?.includes('Reduce motion'),
    );
    const input = label?.querySelector('input');
    expect(input).toBeTruthy();
    click(/** @type {HTMLElement} */ (input));
    await wait(20);
    expect(m.client.getSnapshot().effective.reduce_motion).toBe(true);
    expect(m.mem.state.values.reduce_motion).toBe(true);
  });

  it('opens behaviour and translation sections', async () => {
    const b = await mountPrefs({ path: '/preferences/behaviour' });
    await wait(50);
    await vi.waitFor(() => expect(b.scope.textContent).toContain('Submit comments with'));
    const tr = await mountPrefs({ path: '/preferences/translation' });
    await wait(50);
    await vi.waitFor(() => expect(tr.scope.textContent).toContain('Translate content'));
  });

  it('changes the comment key by keyboard in a shadow root', async () => {
    const m = await mountPrefs({ path: '/preferences/behaviour', shadow: true });
    await wait(50);
    await vi.waitFor(() => expect(m.scope.textContent).toContain('Mod+Enter'));
    const radio = [...m.scope.querySelectorAll('input[type=radio]')].find(
      (r) => r.closest('label')?.textContent === 'Mod+Enter',
    );
    expect(radio).toBeTruthy();
    act(() => /** @type {HTMLElement} */ (radio).focus());
    press('ArrowUp', radio);
    await wait(20);
    expect(m.client.getSnapshot().effective.comment_submit_key).toBe('enter');
  });

  it('disables locked layout actions and associates the lock explanation', async () => {
    const adapter = createMemoryPrefsAdapter({ locked: ['shell_layout'] });
    const m = await mountPrefs({ path: '/preferences/layout', adapter, shadow: true });
    await wait(50);
    await vi.waitFor(() => expect(m.scope.textContent).toContain('Reset sidebar layout'));
    const button = [...m.scope.querySelectorAll('button')].find(
      (b) => b.textContent === 'Reset sidebar layout',
    );
    expect(button?.disabled).toBe(true);
    const note = [...m.scope.querySelectorAll('[id]')].find(
      (e) => e.id === button?.getAttribute('aria-describedby'),
    );
    expect(note?.textContent).toContain('Managed by your administrator');
  });

  it('resets the real layout store through the preferences adapter', async () => {
    const m = await mountPrefs({ path: '/preferences/layout' });
    await wait(50);
    await vi.waitFor(() => expect(m.scope.textContent).toContain('Reset sidebar layout'));
    await act(async () => {
      m.layoutStore.set({ v: 1, sidebar: { width: 300 } });
      await m.layoutStore.flush();
    });
    const button = [...m.scope.querySelectorAll('button')].find(
      (b) => b.textContent === 'Reset sidebar layout',
    );
    click(/** @type {HTMLElement} */ (button));
    await act(async () => {
      await m.layoutStore.flush();
    });
    expect(m.layoutStore.get()).toBeNull();
    expect(m.mem.state.values.shell_layout).toBeNull();
  });

  it('shows hidden entries while preserving order and team state', () => {
    const layout = {
      v: 1,
      sidebar: {
        width: 250,
        sections: [
          { id: 'personal', hidden: true, items: ['a'], hidden_items: ['a'] },
          { id: 'teams', items: { t: { collapsed: true, hidden_children: ['b'] } } },
        ],
      },
    };
    expect(showHidden(layout)).toEqual({
      v: 1,
      sidebar: {
        width: 250,
        sections: [
          { id: 'personal', hidden: false, items: ['a'], hidden_items: [] },
          {
            id: 'teams',
            hidden: false,
            hidden_items: [],
            items: { t: { collapsed: true, hidden_children: [] } },
          },
        ],
      },
    });
  });
});
