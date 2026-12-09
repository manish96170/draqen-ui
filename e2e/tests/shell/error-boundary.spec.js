import { expect, test } from '../../fixtures/host-session.js';

test('a page that throws shows the route fallback, keeps the shell and reports draqen:error', async ({
  page,
}) => {
  await page.goto('/_example');
  await expect(page.locator('draqen-app [data-dq-outlet][data-dq-status="ok"]')).toContainText(
    'Example feature page',
  );
  await page.evaluate(() => {
    const w = /** @type {any} */ (window);
    w.__errors = [];
    document.addEventListener('draqen:error', (e) =>
      w.__errors.push(/** @type {any} */ (e).detail),
    );
  });
  await page.evaluate(() =>
    /** @type {any} */ (document.querySelector('draqen-app')).navigate('/_example/crash/now'),
  );
  const alert = page.locator('draqen-app [role="alert"][data-dq-error="route"]');
  await expect(alert).toContainText('This page could not be shown');
  await expect(alert).toBeFocused();
  await expect(page.locator('draqen-app [data-dq-slot="main"]')).toBeAttached();
  await expect(page.locator('draqen-app [data-dq-slot="sidebar"]')).toBeAttached();
  const errors = await page.evaluate(() => /** @type {any} */ (window).__errors);
  expect(errors).toHaveLength(1);
  expect(errors[0]).toMatchObject({
    code: 'render_failed',
    fatal: false,
    boundary: 'route',
    routeId: 'example.crash',
  });
  const color = await alert.evaluate((el) => getComputedStyle(el).borderTopColor);
  expect(color).not.toBe('rgba(0, 0, 0, 0)');

  await page.evaluate(() =>
    /** @type {any} */ (document.querySelector('draqen-app')).navigate('/_example'),
  );
  await expect(page.locator('draqen-app [data-dq-error]')).toHaveCount(0);
  await expect(page.locator('draqen-app [data-dq-outlet]')).toContainText('Example feature page');
});

test('Try again re-renders the page and Reload reloads', async ({ page }) => {
  await page.goto('/_example/crash/now');
  const alert = page.locator('draqen-app [role="alert"][data-dq-error="route"]');
  await expect(alert).toBeVisible();
  await alert.getByRole('button', { name: 'Try again' }).click();
  await expect(alert).toBeVisible();
  await Promise.all([
    page.waitForEvent('load'),
    alert.getByRole('button', { name: 'Reload' }).click(),
  ]);
  await expect(page.locator('draqen-app [role="alert"][data-dq-error="route"]')).toBeVisible();
});
