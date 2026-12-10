import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

/** @param {import('@playwright/test').Page} page */
const names = (page) => page.locator('[data-testid^="item-"]').allTextContents();

for (const mount of ['shadow', 'light']) {
  test.describe(`reorder kit, ${mount} mount`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/e2e/fixtures/reorder-host.html?mount=${mount}`);
      await expect(page.getByTestId('item-a')).toBeVisible();
    });

    test('lift, move, drop with announcements and focus kept', async ({ page }) => {
      const status = page.getByRole('status');
      await page.getByTestId('item-a').focus();
      await page.keyboard.press('Space');
      await expect(status).toHaveText(/^Picked up Alpha\. Position 1 of 4\./);
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowDown');
      expect(await names(page)).toEqual(['Beta', 'Gamma', 'Alpha', 'Delta']);
      await expect(page.getByTestId('item-a')).toBeFocused();
      await expect(status).toHaveText('Moved Alpha to position 3 of 4');
      await page.keyboard.press('Space');
      await expect(status).toHaveText('Dropped Alpha at position 3 of 4.');
      await expect(page.getByTestId('item-a')).toBeFocused();
    });

    test('Escape cancels and restores the order', async ({ page }) => {
      await page.getByTestId('item-b').focus();
      await page.keyboard.press('Space');
      await page.keyboard.press('End');
      expect(await names(page)).toEqual(['Alpha', 'Gamma', 'Delta', 'Beta']);
      await page.keyboard.press('Escape');
      expect(await names(page)).toEqual(['Alpha', 'Beta', 'Gamma', 'Delta']);
      await expect(page.getByRole('status')).toHaveText(
        /^Cancelled\. Beta is back at position 2 of 4/,
      );
      await expect(page.getByTestId('item-b')).toBeFocused();
    });

    test('Alt+Arrow and handle buttons reorder without a lift', async ({ page }) => {
      await page.getByTestId('item-d').focus();
      await page.keyboard.press('Alt+ArrowUp');
      expect(await names(page)).toEqual(['Alpha', 'Beta', 'Delta', 'Gamma']);
      await page.keyboard.press('Alt+Shift+ArrowUp');
      expect(await names(page)).toEqual(['Delta', 'Alpha', 'Beta', 'Gamma']);
      await page.getByRole('button', { name: 'Move Gamma up' }).click();
      expect(await names(page)).toEqual(['Delta', 'Alpha', 'Gamma', 'Beta']);
      await expect(page.getByTestId('item-c')).toBeFocused();
    });

    test('has no axe violations while lifted', async ({ page }) => {
      await page.getByTestId('item-a').focus();
      await page.keyboard.press('Space');
      await page.addScriptTag({ path: axePath });
      const violations = await page.evaluate(async () => {
        const result = await /** @type {any} */ (window).axe.run(document);
        return result.violations.map((/** @type {any} */ v) => `${v.id}: ${v.nodes.length}`);
      });
      expect(violations).toEqual([]);
    });
  });
}
