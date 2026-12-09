import { expect, test } from '../../fixtures/host-session.js';

/** Deep active element, descending through open shadow roots. */
const deepActive = () => {
  let a = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a;
};

// The dev server builds the `_example` feature in: its shortcut `G X` and its command "Open example" show up in the list.
let mod = 'Control';

for (const mount of ['shadow', 'light']) {
  test.describe(`shortcut help dialog, ${mount} mount`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/e2e/fixtures/hostile-host.html?mount=${mount}`);
      await expect(page.getByTestId('probe-open')).toBeVisible();
      await page.getByTestId('probe-open').focus();
      mod = await page.evaluate(() => {
        const nav = /** @type {any} */ (navigator);
        const hint = nav.userAgentData?.platform || nav.platform || nav.userAgent;
        return /Mac|iPhone|iPad|iPod/i.test(hint) ? 'Meta' : 'Control';
      });
    });

    test('? opens a labelled dialog listing the keymap by scope; focus stays inside; Esc returns focus', async ({
      page,
    }) => {
      await page.keyboard.press('?');
      const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('heading', { name: 'General' })).toBeVisible();
      const commandMenu = dialog.locator('[data-dq-action="app.command_menu"]');
      await expect(commandMenu).toContainText('Open command menu');
      await expect(commandMenu.locator('kbd')).toHaveText(mod === 'Meta' ? '\u2318K' : 'Ctrl+K');
      await expect(dialog.locator('[data-dq-action="app.shortcut_help"] kbd')).toHaveText('?');
      await expect(dialog.locator('[data-dq-action="example.open"]')).toContainText('Open example');
      await expect(dialog.locator('[data-dq-action="example.open"] kbd')).toHaveText('G X');

      for (let i = 0; i < 4; i++) {
        await page.keyboard.press('Tab');
        const inside = await page.evaluate((deep) => {
          const active = /** @type {Element | null} */ (new Function(`return (${deep})()`)());
          return active?.closest('[role="dialog"]') !== null;
        }, deepActive.toString());
        expect(inside).toBe(true);
      }
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(page.getByTestId('probe-open')).toBeFocused();
    });

    test('the command menu offers "Show keyboard shortcuts"', async ({ page }) => {
      await page.keyboard.press(`${mod}+k`);
      const input = page.getByRole('combobox', { name: 'Search commands' });
      await input.fill('keyboard');
      const option = page.getByRole('option', { name: /Show keyboard shortcuts/ });
      await expect(option).toBeVisible();
      await expect(option.locator('kbd')).toHaveText('?');
      await expect(input).toHaveAttribute('aria-activedescendant', /.+/);
      await page.keyboard.press('Enter');
      await expect(page.getByRole('dialog', { name: 'Command menu' })).toBeHidden();
      const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
      await expect(dialog).toBeVisible();
      await page.getByRole('button', { name: 'Close' }).click();
      await expect(dialog).toBeHidden();
    });

    test('? typed into a field is text, not a shortcut', async ({ page }) => {
      await page.getByTestId('probe-open').focus();
      await page.evaluate(() => {
        const host = document.querySelector('draqen-app');
        const root = host?.shadowRoot ?? host;
        const input = document.createElement('input');
        input.setAttribute('data-testid', 'scratch');
        input.setAttribute('aria-label', 'scratch');
        root?.querySelector('[data-dq-shell]')?.append(input);
      });
      await page.getByLabel('scratch').focus();
      await page.keyboard.press('?');
      await expect(page.getByLabel('scratch')).toHaveValue('?');
      await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeHidden();
    });
  });
}
