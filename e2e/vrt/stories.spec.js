import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

// One screenshot per story of the Ladle build (build/meta.json lists them). A story WITHOUT a baseline is reported
// (warning annotation + `::warning::` line) and passes, so the job can go green before the first baselines are
// committed; a story WITH a baseline that differs always fails. UPDATE_VRT=1 writes every baseline.
const BASELINES = path.resolve('e2e/vrt/baselines');
const meta = JSON.parse(fs.readFileSync(path.resolve('build/meta.json'), 'utf8'));
const ids = Object.keys(meta.stories ?? {});

test('the build has stories', () => {
  expect(ids.length).toBeGreaterThan(0);
});

for (const id of ids) {
  test(`story ${id}`, async ({ page }) => {
    await page.goto(`/?story=${encodeURIComponent(id)}&mode=preview`);
    await page.waitForLoadState('networkidle');
    const name = `${id}.png`;
    if (!process.env.UPDATE_VRT && !fs.existsSync(path.join(BASELINES, name))) {
      const msg = `no baseline for story "${id}" (e2e/vrt/baselines/${name}): not compared. Run the ci workflow with update-vrt-baselines and commit the artifact.`;
      test.info().annotations.push({ type: 'warning', description: msg });
      console.log(`::warning title=stories-vrt::${msg}`);
      await test.info().attach(name, { body: await page.screenshot(), contentType: 'image/png' });
      return;
    }
    await expect(page).toHaveScreenshot(name);
  });
}
