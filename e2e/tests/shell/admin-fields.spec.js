import { expect, test } from '../../fixtures/host-session.js';

// The Fields page (F06) in the real app against the mock API (tools/mock-server). Each test owns a mock scope.
// The `fieldadmin` identity holds every field atom; `fieldreader` only reads the definitions.

/** @param {import('@playwright/test').TestInfo} info */
const scopeOf = (info) => `fields-${info.project.name}-${info.testId}`;

/** @param {import('@playwright/test').Page} page @param {string} scope */
async function scopeApi(page, scope) {
  await page.route('**/v1/**', (route) =>
    route.continue({ headers: { ...route.request().headers(), 'x-mock-scope': scope } }),
  );
}

/** @param {import('@playwright/test').Page} page @param {string} who */
async function openFields(page, who) {
  await page.goto('/e2e/fixtures/hostile-host.html?mount=shadow');
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  await page.evaluate((email) => {
    const el = /** @type {any} */ (document.querySelector('draqen-app'));
    el.tokenProvider = async () => `mock:${email}`;
  }, who);
  await expect(page.getByRole('banner')).toBeVisible();
  await page.evaluate(() =>
    /** @type {any} */ (document.querySelector('draqen-app')).navigate('/admin/fields'),
  );
}

test('lists the fields, searches, and creates a custom field with the keyboard', async ({
  page,
}, info) => {
  await scopeApi(page, scopeOf(info));
  await openFields(page, 'fieldadmin@example.test');
  await expect(page.getByRole('heading', { name: 'Fields', level: 1 })).toBeVisible();
  await expect(page.getByRole('row', { name: /Customer tier/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /Legacy reference/ })).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Search fields' }).fill('story');
  await expect(page.getByRole('row', { name: /Story points/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /Customer tier/ })).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Search fields' }).fill('');

  await page.getByRole('button', { name: 'New field' }).focus();
  await page.keyboard.press('Enter');
  const dialog = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('heading', { name: 'New custom field' }) });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Create field' }).click();
  await expect(dialog.getByText(/Enter a name and a key/)).toBeVisible();
  await dialog.getByRole('textbox', { name: /^Name/ }).fill('Region');
  await dialog.getByRole('button', { name: 'Create field' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('row', { name: /Region/ })).toBeVisible();
});

test('a field opens in a drawer with usage, disabled operations, and archives', async ({
  page,
}, info) => {
  await scopeApi(page, scopeOf(info));
  await openFields(page, 'fieldadmin@example.test');
  const row = page.getByRole('row', { name: /Customer tier/ });
  await row.focus();
  await page.keyboard.press('Enter');
  const drawer = page.getByRole('dialog', { name: 'Customer tier' });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByText('Gold customers')).toBeVisible();
  await expect(drawer.getByRole('button', { name: /Change type/ })).toBeDisabled();
  await expect(drawer.getByRole('button', { name: /Backfill/ })).toBeDisabled();
  await drawer.getByRole('button', { name: 'Archive' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Archive field' }).click();
  await expect(page.getByRole('row', { name: /Customer tier/ })).toHaveCount(0);
});

test('the matrix shows sources and discards the draft', async ({ page }, info) => {
  await scopeApi(page, scopeOf(info));
  await openFields(page, 'fieldadmin@example.test');
  await page.getByRole('tab', { name: 'Configuration matrix' }).click();
  await expect(page.getByText('Draft in progress')).toBeVisible();
  await page.getByRole('button', { name: 'Discard draft' }).first().click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Discard draft' }).click();
  await expect(page.getByText('Draft in progress')).toHaveCount(0);
});

test('a reader can look at the fields but has no create, edit or matrix tab', async ({
  page,
}, info) => {
  await scopeApi(page, scopeOf(info));
  await openFields(page, 'fieldreader@example.test');
  await expect(page.getByRole('row', { name: /Customer tier/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'New field' })).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Configuration matrix' })).toHaveCount(0);
});

test('a failed list shows the error state and Try again recovers', async ({
  page,
  request,
}, info) => {
  const scope = scopeOf(info);
  await scopeApi(page, scope);
  await request.post(`/__mock/fail-next?scope=${encodeURIComponent(scope)}`, {
    data: { status: 500, code: 'server_error', count: 3 },
  });
  await openFields(page, 'fieldadmin@example.test');
  await expect(page.getByText('Could not load fields')).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('row', { name: /Customer tier/ })).toBeVisible();
});
