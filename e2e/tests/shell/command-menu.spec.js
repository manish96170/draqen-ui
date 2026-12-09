import { expect, test } from '../../fixtures/host-session.js';

/** Deep active element, descending through open shadow roots. */
const deepActive = () => {
  let a = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a;
};

// The dev server builds the `_example` feature in: its command "Open example", its nav item and its `G X`
// shortcut are what these tests drive.
/** The key the app reads as `Mod`, from the same platform hints it uses (emulated user agents differ from the OS). */
let mod = 'Control';

for (const mount of ['shadow', 'light']) {
  test.describe(`command menu, ${mount} mount`, () => {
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

    test('Mod+K opens a combobox over a listbox; focus stays inside the app; Esc returns focus', async ({
      page,
    }) => {
      await page.keyboard.press(`${mod}+k`);
      const dialog = page.getByRole('dialog', { name: 'Command menu' });
      await expect(dialog).toBeVisible();
      const input = page.getByRole('combobox', { name: 'Search commands' });
      await expect(input).toBeFocused();
      await expect(page.getByRole('listbox', { name: 'Results' })).toBeVisible();
      await expect(page.getByRole('option', { name: /Open example/ })).toBeVisible();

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

    test('typing filters with fuzzy matching and Enter runs the command', async ({ page }) => {
      await page.keyboard.press(`${mod}+k`);
      const input = page.getByRole('combobox', { name: 'Search commands' });
      await input.fill('opexa');
      const options = page.getByRole('option');
      await expect(options).toHaveCount(1);
      await expect(options.first()).toContainText('Open example');
      await expect(input).toHaveAttribute('aria-activedescendant', /.+/);
      await page.keyboard.press('Enter');
      await expect(page.getByRole('dialog', { name: 'Command menu' })).toBeHidden();
      await expect(page.getByTestId('probe-open')).toBeFocused();
      await page.keyboard.press(`${mod}+k`);
      await page.getByRole('combobox', { name: 'Search commands' }).fill('zzzzqq');
      await expect(page.getByText('No results')).toBeVisible();
      await expect(page.getByRole('status').filter({ hasText: '0 results' })).toBeAttached();
    });

    test('Mod+K again closes the menu, and the key is not captured outside the app', async ({
      page,
    }) => {
      await page.keyboard.press(`${mod}+k`);
      await expect(page.getByRole('dialog', { name: 'Command menu' })).toBeVisible();
      await expect(page.getByRole('combobox', { name: 'Search commands' })).toBeFocused();
      await page.keyboard.press(`${mod}+k`);
      await expect(page.getByRole('dialog', { name: 'Command menu' })).toBeHidden();
      await expect(page.getByTestId('probe-open')).toBeFocused();
      await page.evaluate(
        (deep) => /** @type {HTMLElement} */ (new Function(`return (${deep})()`)())?.blur(),
        deepActive.toString(),
      );
      await page.keyboard.press(`${mod}+k`);
      await expect(page.getByRole('dialog', { name: 'Command menu' })).toBeHidden();
    });

    test('reopening the menu takes under 50 ms (the chunk is loaded and the dialog stays mounted)', async ({
      page,
    }, testInfo) => {
      await page.keyboard.press(`${mod}+k`);
      await expect(page.getByRole('dialog', { name: 'Command menu' })).toBeVisible();
      await expect(page.getByRole('combobox', { name: 'Search commands' })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog', { name: 'Command menu' })).toBeHidden();
      // WebKit may leave focus on the body after the dialog closes; the timing below is about opening.
      await page.getByTestId('probe-open').focus();
      await page.evaluate(() => {
        const w = /** @type {any} */ (window);
        w.__opened = new Promise((resolve) => {
          let t0 = 0;
          window.addEventListener('keydown', () => (t0 = performance.now()), true);
          const poll = () => {
            const host = document.querySelector('draqen-app');
            const root = host?.shadowRoot ?? host;
            if (t0 && root?.querySelector('[role="dialog"]')) resolve(performance.now() - t0);
            else requestAnimationFrame(poll);
          };
          poll();
        });
      });
      await page.keyboard.press(`${mod}+k`);
      const ms = await page.evaluate(() => /** @type {any} */ (window).__opened);
      console.log(`command menu reopen: ${Math.round(ms)} ms`);
      // 50 ms is the budget (F26 9.9); the non-required cross-browser job runs on shared runners.
      expect(ms).toBeLessThan(testInfo.project.name === 'chromium' ? 50 : 120);
    });
  });
}
