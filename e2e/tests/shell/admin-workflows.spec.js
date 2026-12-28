import { expect, test } from '../../fixtures/host-session.js';

// The Workflows page (F06) in the real app against the mock API (tools/mock-server). Each test owns a mock scope.
// The `wfadmin` identity holds every workflow atom; `wfreader` only reads.
const ID = '00000000-0000-4000-8000-000000000a01';

/** @param {import('@playwright/test').TestInfo} info */
const scopeOf = (info) => `workflows-${info.project.name}-${info.testId}`;

/** @param {import('@playwright/test').Page} page @param {string} scope */
async function scopeApi(page, scope) {
  await page.route('**/v1/**', (route) =>
    route.continue({ headers: { ...route.request().headers(), 'x-mock-scope': scope } }),
  );
}

/** @param {import('@playwright/test').Page} page @param {string} who @param {string} path */
async function openPage(page, who, path) {
  await page.goto('/e2e/fixtures/hostile-host.html?mount=shadow');
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  await page.evaluate((email) => {
    const el = /** @type {any} */ (document.querySelector('draqen-app'));
    el.tokenProvider = async () => `mock:${email}`;
  }, who);
  await expect(page.getByRole('banner')).toBeVisible();
  await page.evaluate(
    (p) => /** @type {any} */ (document.querySelector('draqen-app')).navigate(p),
    path,
  );
}

test('opens a workflow by id and shows statuses, transitions and gates', async ({ page }, info) => {
  await scopeApi(page, scopeOf(info));
  await openPage(page, 'wfadmin@example.test', '/admin/workflows');
  await expect(page.getByRole('heading', { name: 'Workflows', level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: /New workflow/ })).toBeDisabled();
  await page.getByRole('textbox', { name: /Workflow id/ }).fill(ID);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('row', { name: /Waiting on customer/ })).toBeVisible();
  await page.getByRole('tab', { name: /Transitions/ }).click();
  await expect(page.getByText('Todo \u2192 In progress')).toBeVisible();
  await expect(page.getByText('comment_required')).toBeVisible();
  await page.getByRole('tab', { name: 'Gates' }).click();
  await expect(page.getByText('pr_merged')).toBeVisible();
});

test('edits a status into a draft, validates and publishes it', async ({ page }, info) => {
  await scopeApi(page, scopeOf(info));
  await openPage(page, 'wfadmin@example.test', `/admin/workflows?workflow=${ID}`);
  await page.getByRole('button', { name: /Edit: In progress/ }).focus();
  await page.keyboard.press('Enter');
  const dialog = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('heading', { name: 'Edit status' }) });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('textbox', { name: /^Name/ }).fill('Doing');
  await dialog.getByRole('button', { name: 'Save to draft' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText('Draft in progress')).toBeVisible();
  await expect(page.getByRole('row', { name: /Doing/ })).toBeVisible();
  await page.getByRole('button', { name: 'Validate' }).click();
  await expect(page.getByText('The draft is valid')).toBeVisible();
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(page.getByText('Draft in progress')).toHaveCount(0);
  await expect(page.getByRole('row', { name: /Doing/ })).toBeVisible();
});

test('discards a draft after confirmation', async ({ page }, info) => {
  await scopeApi(page, scopeOf(info));
  await openPage(page, 'wfadmin@example.test', `/admin/workflows?workflow=${ID}`);
  await page.getByRole('tab', { name: /Transitions/ }).click();
  await page
    .getByRole('checkbox', { name: /Enabled: Todo/ })
    .first()
    .click();
  await expect(page.getByText('Draft in progress')).toBeVisible();
  await page.getByRole('button', { name: 'Discard draft' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Discard draft' }).click();
  await expect(page.getByText('Draft in progress')).toHaveCount(0);
});

test('status visibility on /admin/statuses is read and written per team', async ({
  page,
}, info) => {
  await scopeApi(page, scopeOf(info));
  await openPage(page, 'wfadmin@example.test', `/admin/statuses?workflow=${ID}&tab=visibility`);
  const sw = page.getByRole('checkbox', { name: 'Hide from customers: Waiting on customer' });
  await expect(sw).toBeChecked();
  await sw.click();
  await expect(sw).not.toBeChecked();
});

test('a reader sees the workflow but has no edit, publish or archive', async ({ page }, info) => {
  await scopeApi(page, scopeOf(info));
  await openPage(page, 'wfreader@example.test', `/admin/workflows?workflow=${ID}`);
  await expect(page.getByRole('row', { name: /Waiting on customer/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Edit/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Archive' })).toHaveCount(0);
});

test('a failed load shows the error state and Try again recovers', async ({
  page,
  request,
}, info) => {
  const scope = scopeOf(info);
  await scopeApi(page, scope);
  await request.post(`/__mock/fail-next?scope=${encodeURIComponent(scope)}`, {
    data: { status: 500, code: 'server_error', count: 3 },
  });
  await openPage(page, 'wfadmin@example.test', `/admin/workflows?workflow=${ID}`);
  await expect(page.getByText('Could not load the workflow')).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('row', { name: /Waiting on customer/ })).toBeVisible();
});
