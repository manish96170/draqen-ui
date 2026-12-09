import { expect, test } from '../../fixtures/host-session.js';

// The dev server builds the `_example` feature in (dev: true): its nav item "Example" feeds the sidebar.

for (const mount of ['shadow', 'light']) {
  test.describe(`shell layout, ${mount} mount`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/e2e/fixtures/hostile-host.html?mount=${mount}`);
      await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
    });

    test('exposes banner, navigation and main landmarks and no empty footer', async ({ page }) => {
      await expect(page.getByRole('banner')).toBeVisible();
      await expect(page.getByRole('main')).toBeVisible();
      await expect(page.getByRole('contentinfo')).toHaveCount(0);
    });

    test('the sidebar lists registry nav items and the router Link navigates', async ({ page }) => {
      const link = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', {
        name: 'Example',
      });
      await expect(link).toBeVisible();
      await expect(link).not.toHaveAttribute('aria-current', 'page');
      await link.click();
      await expect(page.locator('[data-dq-outlet][data-dq-status="ok"]')).toContainText(
        'Example feature page',
      );
      await expect(link).toHaveAttribute('aria-current', 'page');
    });

    test('host styles do not reach the nav link', async ({ page }) => {
      const link = page.getByRole('link', { name: 'Example' });
      const s = await link.evaluate((el) => {
        const c = getComputedStyle(el);
        return {
          font: c.fontFamily,
          display: c.display,
          decoration: c.textDecorationLine,
          transform: c.textTransform,
        };
      });
      expect(s.font).toContain('system-ui');
      expect(s.display).toBe('flex');
      expect(s.decoration).toBe('none');
      expect(s.transform).toBe('none');
    });

    test('the skip link moves focus to main', async ({ page }) => {
      const skip = page.getByRole('link', { name: 'Skip to main content' });
      await skip.focus();
      await expect(skip).toBeVisible();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('main')).toBeFocused();
    });

    test('narrow screens hide the sidebar behind a toggle that Escape closes', async ({ page }) => {
      await page.setViewportSize({ width: 400, height: 700 });
      const nav = page.getByRole('navigation', { name: 'Main navigation' });
      const toggle = page.getByRole('button', { name: 'Open navigation' });
      await expect(nav).toBeHidden();
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await toggle.click();
      await expect(nav).toBeVisible();
      await expect(page.getByRole('button', { name: 'Close navigation' })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
      await nav.getByRole('link', { name: 'Example' }).focus();
      await page.keyboard.press('Escape');
      await expect(nav).toBeHidden();
      await expect(toggle).toBeFocused();
    });

    test('wide screens show the sidebar and no toggle', async ({ page }) => {
      await expect(page.getByRole('button', { name: /navigation$/ })).toBeHidden();
    });
  });
}
