import { expect, test } from '../../fixtures/host-session.js';

// Phone smoke (F26-U23), run by the `mobile` project only.
for (const mount of ['shadow', 'light']) {
  test.describe(`phone, ${mount} mount`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/e2e/fixtures/narrow-host.html?w=full&mount=${mount}`);
      await expect(page.getByRole('navigation', { name: 'Main tabs' })).toBeVisible();
    });

    test('shows the bottom bar, no sidebar and no horizontal overflow', async ({ page }) => {
      await expect(page.locator('.dq-root')).toHaveAttribute('data-bp', 'phone');
      await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeHidden();
      const bar = page.getByRole('navigation', { name: 'Main tabs' });
      await expect(bar.getByRole('link')).toHaveCount(3);
      const box = await bar.boundingBox();
      const view = page.viewportSize();
      expect(box && view && box.y + box.height).toBeLessThanOrEqual(view?.height ?? 0);
      for (const target of await bar.locator('a, button').all()) {
        const b = await target.boundingBox();
        expect(b?.height).toBeGreaterThanOrEqual(44);
      }
      const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scroll).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
    });

    test('opens the navigation drawer with the button and Escape closes it', async ({ page }) => {
      const toggle = page.getByRole('button', { name: 'Open navigation' });
      await toggle.click();
      const dialog = page.getByRole('dialog', { name: 'Navigation' });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('link', { name: 'Example' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(toggle).toBeFocused();
    });

    test('opens the same drawer from the Menu tab', async ({ page }) => {
      await page
        .getByRole('navigation', { name: 'Main tabs' })
        .getByRole('button', { name: 'Menu' })
        .click();
      await expect(page.getByRole('dialog', { name: 'Navigation' })).toBeVisible();
    });
  });
}
