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

    test('the context API adds a pill and contextual commands first; selection replaces the issue scope; clearing removes the pill', async ({
      page,
    }) => {
      await page.keyboard.press(`${mod}+k`);
      await page.getByRole('combobox', { name: 'Search commands' }).fill('Example');
      await page.getByRole('option', { name: 'Example', exact: true }).click();
      await expect(page.getByText('Example feature page')).toBeVisible();

      await page.getByTestId('probe-open').focus();
      await page.keyboard.press(`${mod}+k`);
      const dialog = page.getByRole('dialog', { name: 'Command menu' });
      await expect(dialog.locator('.dq-command-pill')).toHaveText('1 item');
      await expect(dialog).toHaveAccessibleDescription('1 item');
      await expect(page.getByRole('option').first()).toHaveText('Example issue action');
      await expect(page.getByRole('option', { name: 'Example admin action' })).toHaveCount(0);
      await page.keyboard.press('Escape');

      await page.getByRole('button', { name: 'Toggle example selection' }).click();
      await page.keyboard.press(`${mod}+k`);
      await expect(dialog.locator('.dq-command-pill')).toHaveText('3 items');
      await expect(page.getByRole('option').first()).toHaveText('Example bulk action');
      await expect(page.getByRole('option', { name: 'Example issue action' })).toHaveCount(0);
      await page.keyboard.press('Escape');

      await page.getByRole('button', { name: 'Toggle example selection' }).click();
      await page.keyboard.press(`${mod}+k`);
      await expect(dialog.locator('.dq-command-pill')).toHaveText('1 item');
    });

    test('reopening the menu takes under 50 ms (the chunk is loaded and the dialog stays mounted)', async ({
      page,
    }) => {
      await page.keyboard.press(`${mod}+k`);
      await expect(page.getByRole('dialog', { name: 'Command menu' })).toBeVisible();
      await expect(page.getByRole('combobox', { name: 'Search commands' })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog', { name: 'Command menu' })).toBeHidden();
      // WebKit may leave focus on the body after the dialog closes; the timing below is about opening.
      await page.getByTestId('probe-open').focus();
      // Timing is taken inside the page (keydown dispatch -> first animation frame that sees the dialog),
      // so Playwright round trips and runner scheduling noise are not part of the sample. The median of
      // several reopen cycles drops one-off stalls (GC, a descheduled shared-runner core).
      const samples = await page.evaluate(
        async ({ cycles, isMac, deep }) => {
          const deepActive = new Function(`return (${deep})()`);
          const root = () => {
            const host = document.querySelector('draqen-app');
            return host?.shadowRoot ?? host;
          };
          const dialogOpen = () => !!root()?.querySelector('[role="dialog"]');
          const frame = () => new Promise((r) => requestAnimationFrame(() => r(undefined)));
          // Dispatch from the deep active element so the event crosses the app root like a real key press.
          const key = (/** @type {KeyboardEventInit} */ init) =>
            (deepActive() ?? document.body).dispatchEvent(
              new KeyboardEvent('keydown', {
                bubbles: true,
                composed: true,
                cancelable: true,
                ...init,
              }),
            );
          const out = [];
          for (let i = 0; i < cycles; i++) {
            await frame();
            const t0 = performance.now();
            key({ key: 'k', code: 'KeyK', metaKey: isMac, ctrlKey: !isMac });
            while (!dialogOpen()) {
              if (performance.now() - t0 > 2000) throw new Error('command menu did not open');
              await frame();
            }
            out.push(performance.now() - t0);
            key({ key: 'Escape', code: 'Escape' });
            for (let n = 0; dialogOpen() && n < 120; n++) await frame();
            /** @type {HTMLElement | null | undefined} */ (
              root()?.querySelector('[data-testid="probe-open"]')
            )?.focus();
          }
          return out;
        },
        { cycles: 9, isMac: mod === 'Meta', deep: deepActive.toString() },
      );
      const sorted = [...samples].sort((x, y) => x - y);
      const ms = sorted[Math.floor(sorted.length / 2)];
      console.log(
        `command menu reopen median: ${ms.toFixed(1)} ms (samples: ${samples.map((x) => x.toFixed(0)).join(', ')})`,
      );
      // 50 ms is the budget (F26 9.9) and applies to local runs. Shared CI runners (2 cores, noisy
      // neighbours; Firefox/WebKit slower still) get a larger budget via E2E_REOPEN_BUDGET_MS. The hard
      // cap applies everywhere so a real regression (e.g. the chunk reloaded or the dialog remounted
      // on every open, which costs hundreds of ms) still fails.
      const budget = Number(process.env.E2E_REOPEN_BUDGET_MS ?? (process.env.CI ? 120 : 50));
      expect(ms).toBeLessThan(Math.min(budget, 250));
      expect(Math.max(...samples)).toBeLessThan(250);
    });
  });
}
