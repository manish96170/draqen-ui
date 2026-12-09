import { expect, test } from '../../fixtures/host-session.js';

// The dev server builds the `_example` feature in (dev: true), so its routes exist here.

test('standalone: the address bar drives the route, navigate() pushes and emits once, back follows', async ({
  page,
}) => {
  await page.goto('/_example/5?peek=DQ-1');
  await expect(page.locator('draqen-app [data-dq-outlet][data-dq-status="ok"]')).toContainText(
    'Example feature page',
  );
  await page.evaluate(() => {
    const w = /** @type {any} */ (window);
    w.__events = [];
    document.addEventListener('draqen:navigate', (e) =>
      w.__events.push(/** @type {any} */ (e).detail),
    );
  });
  await page.evaluate(() =>
    /** @type {any} */ (document.querySelector('draqen-app')).navigate('/_example/6'),
  );
  expect(new URL(page.url()).pathname).toBe('/_example/6');
  await page.goBack();
  await expect.poll(() => new URL(page.url()).pathname).toBe('/_example/5');
  await expect
    .poll(() =>
      page.evaluate(() => /** @type {any} */ (document.querySelector('draqen-app')).route),
    )
    .toBe('/_example/5?peek=DQ-1');
  const events = await page.evaluate(() => /** @type {any} */ (window).__events);
  expect(events.map((/** @type {any} */ e) => e.path)).toEqual([
    '/_example/6',
    '/_example/5?peek=DQ-1',
  ]);
  expect(events[0]).toMatchObject({
    fullPath: '/_example/6',
    replace: false,
    routeId: 'example.item',
  });
});

test('an unknown path renders the notfound status and keeps the page alive', async ({ page }) => {
  await page.goto('/no/such/page');
  await expect(
    page.locator('draqen-app [data-dq-outlet][data-dq-status="notfound"]'),
  ).toBeAttached();
});

test('standalone: a deep link keeps its fragment through start and navigate', async ({ page }) => {
  await page.goto('/_example/5?peek=DQ-1#notes');
  await expect(page.locator('draqen-app [data-dq-outlet][data-dq-status="ok"]')).toBeAttached();
  expect(new URL(page.url()).hash).toBe('#notes');
  await expect
    .poll(() =>
      page.evaluate(() => /** @type {any} */ (document.querySelector('draqen-app')).route),
    )
    .toBe('/_example/5?peek=DQ-1#notes');
  await page.evaluate(() =>
    /** @type {any} */ (document.querySelector('draqen-app')).navigate('/_example/6#x'),
  );
  expect(new URL(page.url()).hash).toBe('#x');
});

test('a page chunk that cannot load shows the route fallback with Reload, and Reload recovers', async ({
  page,
}) => {
  await page.goto('/no/such/page');
  await expect(page.locator('draqen-app [data-dq-outlet]')).toBeAttached();
  const events = page.evaluate(
    () =>
      new Promise((resolve) =>
        document.addEventListener('draqen:error', (e) => resolve(/** @type {any} */ (e).detail), {
          once: true,
        }),
      ),
  );
  let blocked = true;
  await page.route(/ExamplePage/, (route) => (blocked ? route.abort() : route.continue()));
  await page.evaluate(() =>
    /** @type {any} */ (document.querySelector('draqen-app')).navigate('/_example/9'),
  );
  const fallback = page.locator('draqen-app [data-dq-error="route"]');
  await expect(fallback).toBeVisible();
  await expect(fallback).toHaveAttribute('data-dq-error-kind', 'chunk');
  expect(await events).toMatchObject({ code: 'chunk_load_failed', routeId: 'example.item' });
  expect(new URL(page.url()).pathname).toBe('/_example/9');
  await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0);
  blocked = false;
  await page.getByRole('button', { name: 'Reload' }).click();
  await expect(page.locator('draqen-app [data-dq-outlet][data-dq-status="ok"]')).toContainText(
    'Example feature page',
  );
});
