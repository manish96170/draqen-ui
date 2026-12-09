import { expect, test } from '@playwright/test';

const app = (/** @type {import('@playwright/test').Page} */ page) => page.locator('draqen-app');

/** @param {import('@playwright/test').Page} page @param {string} email */
async function signIn(page, email) {
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Continue' }).click();
}

test('unauthenticated users get the sign-in screen, not the app; a bad email is refused', async ({
  page,
}) => {
  await page.goto('/_example/5');
  await expect(page.getByRole('heading', { name: 'Sign in to Draqen' })).toBeFocused();
  await expect(app(page)).not.toContainText('Example feature page');
  await signIn(page, 'nope');
  await expect(page.getByRole('alert')).toContainText('valid email');
});

test('signing in opens the requested page, signing out blocks it again and tells the host', async ({
  page,
}) => {
  await page.goto('/_example/5');
  await page.evaluate(() => {
    const w = /** @type {any} */ (window);
    w.__auth = [];
    document.addEventListener('draqen:auth-error', (e) =>
      w.__auth.push(/** @type {any} */ (e).detail.code),
    );
  });
  await signIn(page, 'member@example.test');
  await expect(app(page)).toContainText('Example feature page');
  await expect(app(page)).toContainText('Signed in as member@example.test');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in to Draqen' })).toBeVisible();
  await expect(app(page)).not.toContainText('Example feature page');
  expect(await page.evaluate(() => /** @type {any} */ (window).__auth)).toContain(
    'unauthenticated',
  );
});

test('a route guarded by an atom shows NoAccess for members and the page for admins', async ({
  page,
}) => {
  await page.goto('/_example/admin');
  await signIn(page, 'member@example.test');
  await expect(
    page.locator('draqen-app [data-dq-outlet][data-dq-status="forbidden"]'),
  ).toContainText('No access');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await signIn(page, 'admin@example.test');
  await expect(page.locator('draqen-app [data-dq-outlet][data-dq-status="ok"]')).toContainText(
    'Example feature page',
  );
});

test('a user without a workspace sees NoAccess for the whole app', async ({ page }) => {
  await page.goto('/_example/5');
  await signIn(page, 'noaccess@example.test');
  await expect(page.getByRole('heading', { name: 'No access' })).toBeVisible();
  await expect(app(page)).not.toContainText('Example feature page');
});

test('host token provider: no sign-in screen, no sign-out, the host owns the session', async ({
  page,
}) => {
  await page.goto('/_example/5');
  await expect(page.getByRole('heading', { name: 'Sign in to Draqen' })).toBeVisible();
  await page.evaluate(() => {
    /** @type {any} */ (document.querySelector('draqen-app')).tokenProvider = async () =>
      'host-token';
  });
  await expect(app(page)).toContainText('Example feature page');
  await expect(page.getByRole('button', { name: 'Sign out' })).toHaveCount(0);
});
