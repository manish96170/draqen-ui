import { defineConfig, devices } from '@playwright/test';

// Visual regression of the Ladle stories (job `stories-vrt`): `npm run test:vrt` builds the stories, serves the
// build and compares each story with its baseline in e2e/vrt/baselines. Baselines are Linux Chromium renders (CI
// font stack): refresh them with `UPDATE_VRT=1` or the `update-vrt-baselines` input of the ci workflow.
const port = Number(process.env.VRT_PORT ?? 61000);

export default defineConfig({
  testDir: 'e2e/vrt',
  snapshotPathTemplate: 'e2e/vrt/baselines/{arg}{ext}',
  updateSnapshots: process.env.UPDATE_VRT ? 'all' : 'none',
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://127.0.0.1:${port}`, ...devices['Desktop Chrome'] },
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.001, animations: 'disabled' } },
  webServer: {
    command: `npx ladle preview --viteConfig tools/ladle/vite.config.mjs --host 127.0.0.1 --port ${port}`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
  },
});
