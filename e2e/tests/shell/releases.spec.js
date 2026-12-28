import { expect, test } from '../../fixtures/host-session.js';

// The Releases page (F11) in the real app against the mock API (tools/mock-server). Each test owns a mock scope.
// The `relmanager` identity holds every version and release atom; `relreader` only reads.

/** @param {import('@playwright/test').TestInfo} info */
const scopeOf = (info) => `releases-${info.project.name}-${info.testId}`;

/** @param {import('@playwright/test').Page} page @param {string} scope */
async function scopeApi(page, scope) {
  await page.route('**/v1/**', (route) =>
    route.continue({ headers: { ...route.request().headers(), 'x-mock-scope': scope } }),
  );
}

/** @param {import('@playwright/test').Page} page @param {string} who */
async function openReleases(page, who) {
  await page.goto('/e2e/fixtures/hostile-host.html?mount=shadow');
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  await page.evaluate((email) => {
    const el = /** @type {any} */ (document.querySelector('draqen-app'));
    el.tokenProvider = async () => `mock:${email}`;
  }, who);
  await expect(page.getByRole('banner')).toBeVisible();
  await page.evaluate(() =>
    /** @type {any} */ (document.querySelector('draqen-app')).navigate('/releases'),
  );
}

test('lists the releases, filters, and creates one with the keyboard after a validation error', async ({
  page,
}, info) => {
  await scopeApi(page, scopeOf(info));
  await openReleases(page, 'relmanager@example.test');
  await expect(page.getByRole('heading', { name: 'Releases', level: 1 })).toBeVisible();
  await expect(page.getByRole('row', { name: /Aurora 1.1/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /Legacy 0.9/ })).toHaveCount(0);
  await expect(page.getByText('Not available yet').first()).toBeVisible();
  await page.getByRole('combobox', { name: 'Search releases' }).fill('2.0');
  await expect(page.getByRole('row', { name: /Aurora 2.0/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /Aurora 1.1/ })).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Search releases' }).fill('');

  await page.getByRole('button', { name: 'New release' }).focus();
  await page.keyboard.press('Enter');
  const dialog = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('heading', { name: 'New release' }) });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Create release' }).click();
  await expect(dialog.getByText('Enter a name for the release.')).toBeVisible();
  await dialog.getByLabel('Name').fill('Aurora 3.0');
  await dialog.getByRole('button', { name: 'Create release' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('row', { name: /Aurora 3.0/ })).toBeVisible();
});

test('a release opens in a drawer with its scope, a refused delete and disabled operations', async ({
  page,
}, info) => {
  await scopeApi(page, scopeOf(info));
  await openReleases(page, 'relmanager@example.test');
  const row = page.getByRole('row', { name: /Aurora 1.1/ });
  await row.focus();
  await page.keyboard.press('Enter');
  const drawer = page.getByRole('dialog', { name: 'Aurora 1.1' });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByText('Crash on startup')).toBeVisible();
  await expect(drawer.getByRole('button', { name: /Release notes/ })).toBeDisabled();
  await expect(drawer.getByRole('button', { name: /Pipeline usage/ })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();

  await page.getByRole('row', { name: /Aurora 1.0/ }).focus();
  await page.keyboard.press('Enter');
  const released = page.getByRole('dialog', { name: 'Aurora 1.0' });
  await released.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete release' }).click();
  await expect(page.getByText(/published release/)).toBeVisible();
});

test('a plain reader sees the releases but has no create, edit or delete', async ({
  page,
}, info) => {
  await scopeApi(page, scopeOf(info));
  await openReleases(page, 'relreader@example.test');
  await expect(page.getByRole('row', { name: /Aurora 1.1/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'New release' })).toHaveCount(0);
  await page.getByRole('row', { name: /Aurora 1.1/ }).focus();
  await page.keyboard.press('Enter');
  const drawer = page.getByRole('dialog', { name: 'Aurora 1.1' });
  await expect(drawer.getByRole('button', { name: 'Delete', exact: true })).toHaveCount(0);
  await expect(drawer.getByRole('button', { name: 'Edit', exact: true })).toHaveCount(0);
});

test('a failed list shows the error state and Try again recovers', async ({ page }, info) => {
  await scopeApi(page, scopeOf(info));
  let failures = 3;
  await page.route(/\/v1\/versions\?/, (route) => {
    if (failures-- <= 0) return route.fallback();
    return route.fulfill({
      status: 500,
      contentType: 'application/problem+json',
      body: JSON.stringify({
        type: 'about:blank',
        title: 'server_error',
        status: 500,
        code: 'server_error',
      }),
    });
  });
  await openReleases(page, 'relmanager@example.test');
  await expect(page.getByText('Could not load releases')).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('row', { name: /Aurora 1.1/ })).toBeVisible();
});
