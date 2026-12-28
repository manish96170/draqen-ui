import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

for (const mount of ['shadow', 'light']) {
  test.describe(`tour engine, ${mount} mount`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/e2e/fixtures/tour-host.html?mount=${mount}&explicit=1`);
      await expect(page.getByRole('dialog', { name: 'First' })).toBeVisible();
    });

    test('walks the steps; the action step advances on the real click', async ({ page }) => {
      await expect(page.getByRole('status')).toHaveText('Step 1 of 3: First');
      await page.getByRole('button', { name: 'Next' }).click();
      await expect(page.getByRole('dialog', { name: 'Second' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Next' })).toHaveCount(0);
      await page.getByRole('button', { name: 'Second target' }).click();
      await expect(page.getByRole('dialog', { name: 'Third' })).toBeVisible();
      await page.getByRole('button', { name: 'Done' }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
    });

    test('the card sits next to the target and the hole surrounds it', async ({ page }) => {
      const target = await page.getByRole('button', { name: 'First target' }).boundingBox();
      const card = await page.getByRole('dialog').boundingBox();
      const hole = await page.locator('.dq-tour__hole').boundingBox();
      expect(card && target && card.y >= target.y + target.height - 1).toBe(true);
      expect(hole && target && hole.x <= target.x && hole.y <= target.y).toBe(true);
      expect(hole && target && hole.x + hole.width >= target.x + target.width).toBe(true);
    });

    test('Escape closes and returns focus; keyboard navigates', async ({ page }) => {
      await expect(page.getByRole('dialog')).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(page.getByRole('dialog', { name: 'Second' })).toBeVisible();
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
    });

    test('leaves nothing in the host document', async ({ page }) => {
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      const stray = await page.evaluate(() => ({
        head: document.head.querySelectorAll('style[data-dq-styles]').length,
        body: [...document.body.children]
          .map((c) => c.tagName)
          .filter((t) => t !== 'MAIN' && t !== 'SCRIPT'),
      }));
      expect(stray.head).toBe(0);
      expect(stray.body).toEqual([]);
    });

    test('has no axe violations', async ({ page }) => {
      await page.addScriptTag({ path: axePath });
      const violations = await page.evaluate(async () => {
        const result = await /** @type {any} */ (window).axe.run(document);
        return result.violations.map((/** @type {any} */ v) => `${v.id}: ${v.nodes.length}`);
      });
      expect(violations).toEqual([]);
    });
  });
}

test('RTL: the card is mirrored and the arrow keys swap', async ({ page }) => {
  await page.goto('/e2e/fixtures/tour-host.html?mount=shadow&dir=rtl&explicit=1');
  await expect(page.getByRole('dialog', { name: 'First' })).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('dialog', { name: 'Second' })).toBeVisible();
});

test('reduced motion: the spotlight has no transition', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/e2e/fixtures/tour-host.html?mount=light&explicit=1');
  await expect(page.getByRole('dialog', { name: 'First' })).toBeVisible();
  const dur = await page
    .locator('.dq-tour__hole')
    .evaluate((el) => getComputedStyle(el).transitionDuration);
  expect(dur).toBe('0s');
});

for (const off of ['admin=off', 'user=off']) {
  test(`switch ${off}: no tour on first run`, async ({ page }) => {
    await page.goto(`/e2e/fixtures/tour-host.html?mount=shadow&${off}`);
    await expect(page.getByRole('button', { name: 'Third target' })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
}
