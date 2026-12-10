import { expect, test } from '../../fixtures/host-session.js';

/** Switch the embedded app to another mock identity (the host token `mock:<email>` adopts it).
 * @param {import('@playwright/test').Page} page @param {string} email */
async function signInAs(page, email) {
  await page.evaluate((/** @type {string} */ who) => {
    const el = /** @type {any} */ (document.querySelector('draqen-app'));
    el.tokenProvider = async () => `mock:${who}`;
  }, email);
}

/** The platform's command key, as the keymap reads it (Cmd on macOS, Ctrl elsewhere).
 * @param {import('@playwright/test').Page} page @param {string} key */
const modifier = (page, key) =>
  page.evaluate((/** @type {string} */ k) => {
    const nav = /** @type {any} */ (navigator);
    const hint = nav.userAgentData?.platform || nav.platform || nav.userAgent;
    return `${/Mac|iPhone|iPad|iPod/i.test(hint) ? 'Meta' : 'Control'}+${k}`;
  }, key);

for (const mount of ['shadow', 'light']) {
  test.describe(`workspace and user menus, ${mount} mount`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/e2e/fixtures/hostile-host.html?mount=${mount}`);
      await expect(page.getByTestId('probe-open')).toBeVisible();
    });

    test('workspace menu: roving focus, Esc returns focus, members and switch follow permissions', async ({
      page,
    }) => {
      await signInAs(page, 'multi@example.test');
      const button = page.getByRole('button', { name: 'Workspace menu: Demo workspace' });
      await expect(button).toBeVisible();
      await button.focus();
      await page.keyboard.press('Enter');
      const menu = page.getByRole('menu', { name: 'Workspace' });
      await expect(menu).toBeVisible();
      await expect(menu.getByRole('menuitem')).toHaveText([
        /^Settings\s*G S$/,
        'Invite and manage members',
        /^Switch workspace\s*O W$/,
        'Log out',
      ]);
      await expect(menu.getByRole('menuitem', { name: /Settings/ })).toBeFocused();
      await page.keyboard.press('ArrowDown');
      await expect(menu.getByRole('menuitem', { name: /Invite and manage/ })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(menu).toBeHidden();
      await expect(button).toBeFocused();
    });

    test('a plain member sees only Settings and Log out', async ({ page }) => {
      await page.getByRole('button', { name: /Workspace menu/ }).click();
      const menu = page.getByRole('menu', { name: 'Workspace' });
      await expect(menu.getByRole('menuitem')).toHaveText([/^Settings/, 'Log out']);
    });

    test('G S goes to settings and O W opens the switcher only with two workspaces', async ({
      page,
    }) => {
      await page.getByTestId('probe-open').focus();
      await page.keyboard.press('g');
      await page.keyboard.press('o');
      await page.keyboard.press('w');
      await expect(page.getByRole('dialog', { name: 'Switch workspace' })).toBeHidden();
      await page.keyboard.press('g');
      await page.keyboard.press('s');
      await expect
        .poll(() =>
          page.evaluate(() => /** @type {any} */ (document.querySelector('draqen-app')).route),
        )
        .toContain('/preferences');

      await signInAs(page, 'multi@example.test');
      await expect(page.getByRole('button', { name: /Workspace menu/ })).toBeVisible();
      await page.getByTestId('probe-open').focus();
      await page.evaluate(() => {
        /** @type {any} */ (window).__switch = [];
        document.addEventListener('draqen:switch-workspace', (e) =>
          /** @type {any} */ (window).__switch.push(/** @type {any} */ (e).detail.workspaceId),
        );
      });
      await page.keyboard.press('o');
      await page.keyboard.press('w');
      const dialog = page.getByRole('dialog', { name: 'Switch workspace' });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('option')).toHaveText([/Demo workspace/, /Second workspace/]);
      await dialog.getByRole('option', { name: 'Second workspace' }).click();
      await expect(dialog).toBeHidden();
      expect(await page.evaluate(() => /** @type {any} */ (window).__switch)).toEqual([
        'wsp_second',
      ]);
    });

    test('the command menu has Settings, Log out and no key for Log out; Log out raises draqen:sign-out', async ({
      page,
    }) => {
      await page.evaluate(() => {
        /** @type {any} */ (window).__out = 0;
        document.addEventListener('draqen:sign-out', () => /** @type {any} */ (window).__out++);
      });
      await page.getByTestId('probe-open').focus();
      await page.keyboard.press(await modifier(page, 'k'));
      const input = page.getByRole('combobox', { name: 'Search commands' });
      await input.fill('log out');
      const option = page.getByRole('option', { name: /Log out/ });
      await expect(option).toBeVisible();
      await expect(option.locator('kbd')).toHaveCount(0);
      await expect(input).toHaveAttribute('aria-activedescendant', /.+/);
      await page.keyboard.press('Enter');
      await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__out)).toBe(1);
    });

    test('user menu: theme and language radios, Log out from the menu', async ({ page }) => {
      await page.evaluate(() => {
        /** @type {any} */ (window).__out = 0;
        document.addEventListener('draqen:sign-out', () => /** @type {any} */ (window).__out++);
      });
      const button = page.getByRole('button', { name: /User menu/ });
      await button.click();
      const menu = page.getByRole('menu', { name: 'User' });
      await expect(menu.getByRole('menuitem', { name: 'Profile' })).toBeVisible();
      await expect(menu.getByRole('menuitem', { name: 'Preferences' })).toBeVisible();
      await menu.getByRole('menuitemradio', { name: 'Dark' }).click();
      await expect(menu).toBeHidden();
      await expect(page.locator('[data-theme]').first()).toHaveAttribute('data-theme', 'dark');
      await button.click();
      await expect(menu.getByRole('menuitemradio', { name: 'Dark' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
      await menu.getByRole('menuitem', { name: 'Log out' }).click();
      await expect.poll(() => page.evaluate(() => /** @type {any} */ (window).__out)).toBe(1);
    });

    test('customers get no workspace menu and a reduced user menu', async ({ page }) => {
      await signInAs(page, 'customer@example.test');
      await expect(page.getByRole('button', { name: /User menu/ })).toBeVisible();
      await expect(page.getByRole('button', { name: /Workspace menu/ })).toHaveCount(0);
      await page.getByRole('button', { name: /User menu/ }).click();
      const menu = page.getByRole('menu', { name: 'User' });
      await expect(menu.getByRole('menuitem', { name: 'Profile' })).toHaveCount(0);
      await expect(menu.getByRole('menuitem', { name: 'Log out' })).toBeVisible();
    });
  });
}
