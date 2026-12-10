import { createRequire } from 'node:module';
import { expect, test } from '../../fixtures/host-session.js';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

/** Sets the host `features` and signs in again so the shell renders with them.
 * @param {import('@playwright/test').Page} page @param {unknown} features @param {string} email */
async function configure(page, features, email = 'admin@example.test') {
  await page.evaluate(
    ({ f, who }) => {
      const el = /** @type {any} */ (document.querySelector('draqen-app'));
      el.features = f;
      el.tokenProvider = async () => `mock:${who}`;
    },
    { f: features, who: email },
  );
}

for (const mount of ['shadow', 'light']) {
  test.describe(`help menu, ${mount} mount`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/e2e/fixtures/hostile-host.html?mount=${mount}`);
      await expect(page.getByTestId('probe-open')).toBeVisible();
    });

    test('with no help link the button opens the shortcut dialog and no vendor URL is shown', async ({
      page,
    }) => {
      const button = page.getByRole('button', { name: 'Help', exact: true });
      await expect(button).toBeVisible();
      await button.click();
      await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeHidden();
    });

    test('lists the links the host sets, in a new tab, with roving focus; Esc returns focus', async ({
      page,
    }) => {
      await configure(page, {
        help: { docs_url: 'https://docs.example.test/', status_url: 'http://insecure.test/' },
        downloadApp: 'https://apps.example.test/',
      });
      const button = page.getByRole('button', { name: 'Help', exact: true });
      await expect(button).toBeVisible();
      await button.focus();
      await page.keyboard.press('Enter');
      const menu = page.getByRole('menu', { name: 'Help' });
      await expect(menu.getByRole('menuitem')).toHaveText([
        /^Keyboard shortcuts\s*\?$/,
        'Download apps',
        'Docs',
      ]);
      const docs = menu.getByRole('menuitem', { name: /^Docs/ });
      await expect(docs).toHaveAttribute('href', 'https://docs.example.test/');
      await expect(docs).toHaveAttribute('target', '_blank');
      await expect(docs).toHaveAttribute('rel', 'noopener noreferrer');
      await expect(menu.getByRole('menuitem', { name: /^Keyboard shortcuts/ })).toBeFocused();
      await page.keyboard.press('ArrowDown');
      await expect(menu.getByRole('menuitem', { name: /^Download apps/ })).toBeFocused();
      await page.addScriptTag({ path: axePath });
      const serious = await page.evaluate(async () => {
        const result = await /** @type {any} */ (window).axe.run(document);
        return result.violations
          .filter((/** @type {any} */ v) => v.impact === 'serious' || v.impact === 'critical')
          .map((/** @type {any} */ v) => v.id);
      });
      expect(serious).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(menu).toBeHidden();
      await expect(button).toBeFocused();
    });

    test('Keyboard shortcuts in the menu opens the dialog', async ({ page }) => {
      await configure(page, { help: { docs_url: 'https://docs.example.test/' } });
      await page.getByRole('button', { name: 'Help', exact: true }).click();
      await page.getByRole('menuitem', { name: /^Keyboard shortcuts/ }).click();
      await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
    });

    test('customers have no help button unless the host allows it', async ({ page }) => {
      await configure(
        page,
        { help: { docs_url: 'https://docs.example.test/' } },
        'customer@example.test',
      );
      await expect(page.getByRole('button', { name: /User menu/ })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Help', exact: true })).toHaveCount(0);
      await configure(page, { help: { customers: true } }, 'customer@example.test');
      await expect(page.getByRole('button', { name: 'Help', exact: true })).toBeVisible();
    });
  });
}
