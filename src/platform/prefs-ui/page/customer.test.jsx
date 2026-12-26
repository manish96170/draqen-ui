// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { mountPrefs } from './prefs.testkit.jsx';

describe('customer preferences', () => {
  it.each(['customer', 'guest'])(
    'limits sections for %s and falls back from disallowed URLs',
    async (memberType) => {
      const { scope } = await mountPrefs({
        memberType,
        path: '/preferences/shortcuts',
        shadow: true,
      });
      await vi.waitFor(() => expect(scope.textContent).toContain('Theme'));
      expect([...scope.querySelectorAll('[role=tab]')].map((tab) => tab.textContent)).toEqual([
        'Appearance and regional',
        'Notifications',
        'Translation',
        'Accessibility',
      ]);
      expect(scope.querySelector('[aria-selected=true]')?.textContent).toBe(
        'Appearance and regional',
      );
      expect(scope.textContent).toContain('Language');
    },
  );
});
