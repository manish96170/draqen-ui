import { expect, test } from '../../fixtures/host-session.js';

// Shell smoke journeys (F26 section 12) against the dev server and its mock API (tools/mock-server). The dev
// server builds the `_example` feature in, so its nav item, route and crash page exist here.

/** @typedef {import('@playwright/test').Page} Page */

const MOUNTS = ['shadow', 'light'];
const app = (/** @type {string} */ sel) => `draqen-app ${sel}`;

/** @param {Page} page @param {string} to */
const navigate = (page, to) =>
  page.evaluate((p) => /** @type {any} */ (document.querySelector('draqen-app')).navigate(p), to);

for (const mount of MOUNTS) {
  test.describe(`shell smoke, ${mount} mount @smoke`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/e2e/fixtures/hostile-host.html?mount=${mount}`);
      await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
    });

    test('boots with the shell landmarks in the requested mount and the light theme', async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: 'light' });
      const info = await page.evaluate(() => {
        const el = document.querySelector('draqen-app');
        const root = (el?.shadowRoot ?? el)?.querySelector('.dq-root');
        return {
          shadow: Boolean(el?.shadowRoot),
          mount: root?.getAttribute('data-dq-mount'),
          theme: root?.getAttribute('data-theme'),
        };
      });
      expect(info).toEqual({ shadow: mount === 'shadow', mount, theme: 'light' });
      await expect(page.getByRole('banner')).toBeVisible();
      await expect(page.getByRole('main')).toBeVisible();
    });

    test('the registry nav item and router navigation emit draqen:navigate and update the route', async ({
      page,
    }) => {
      await page.evaluate(() => {
        const w = /** @type {any} */ (window);
        w.__nav = [];
        document.addEventListener('draqen:navigate', (e) =>
          w.__nav.push(/** @type {any} */ (e).detail.path),
        );
      });
      const link = page
        .getByRole('navigation', { name: 'Main navigation' })
        .getByRole('link', { name: 'Example' });
      await link.click();
      await expect(page.locator('[data-dq-outlet][data-dq-status="ok"]')).toContainText(
        'Example feature page',
      );
      await navigate(page, '/_example/7');
      await expect
        .poll(() =>
          page.evaluate(() => /** @type {any} */ (document.querySelector('draqen-app'))?.route),
        )
        .toBe('/_example/7');
      expect(await page.evaluate(() => /** @type {any} */ (window).__nav)).toEqual([
        '/_example',
        '/_example/7',
      ]);
    });

    test('Mod+K opens the command menu and Escape closes it', async ({ page }) => {
      await page.getByRole('link', { name: 'Example' }).focus();
      const mod = await page.evaluate(() => {
        const nav = /** @type {any} */ (navigator);
        const hint = nav.userAgentData?.platform || nav.platform || nav.userAgent;
        return /Mac|iPhone|iPad|iPod/i.test(hint) ? 'Meta' : 'Control';
      });
      await page.keyboard.press(`${mod}+k`);
      await expect(page.getByRole('dialog', { name: 'Command menu' })).toBeVisible();
      await expect(page.getByRole('option', { name: /Open example/ })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog', { name: 'Command menu' })).toBeHidden();
    });

    test('a crashing page shows the route fallback, keeps the shell and recovers', async ({
      page,
    }) => {
      await navigate(page, '/_example/crash/now');
      const alert = page.locator(app('[role="alert"][data-dq-error="route"]'));
      await expect(alert).toContainText('This page could not be shown');
      await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
      await navigate(page, '/_example');
      await expect(page.locator(app('[data-dq-error]'))).toHaveCount(0);
    });
  });
}

test('i18n: the locale switches at runtime (dir, lang) without reloading @smoke', async ({
  page,
}) => {
  await page.goto('/e2e/fixtures/i18n-host.html');
  await page.waitForFunction(() => /** @type {any} */ (window).__ready === true);
  // The app's own runtime still loads its `auth` namespace after binding the root, and that publish re-applies
  // its locale (en). The shell rendering means that publish has happened, so the host's switch cannot be undone.
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  const read = () =>
    page.evaluate(() => {
      const root = document.querySelector('draqen-app')?.shadowRoot?.querySelector('.dq-root');
      return { lang: root?.getAttribute('lang'), dir: root?.getAttribute('dir') };
    });
  expect(await read()).toEqual({ lang: 'en', dir: 'ltr' });
  await page.evaluate(() => /** @type {any} */ (window).__i18n.setLocale('ar'));
  await expect.poll(read).toEqual({ lang: 'ar', dir: 'rtl' });
  await page.evaluate(() => /** @type {any} */ (window).__i18n.setLocale('fr'));
  await expect.poll(read).toEqual({ lang: 'fr', dir: 'ltr' });
});
