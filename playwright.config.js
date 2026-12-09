import { defineConfig, devices } from '@playwright/test';

// Chromium is the default (local runs and the required CI job). Firefox and WebKit run in the
// non-required `e2e-browsers` job: E2E_BROWSERS=firefox,webkit (ci-cd.md stage 8).
const catalog = {
  chromium: devices['Desktop Chrome'],
  firefox: devices['Desktop Firefox'],
  webkit: devices['Desktop Safari'],
};
const names = (process.env.E2E_BROWSERS ?? 'chromium').split(',').map((s) => s.trim());

export default defineConfig({
  testDir: 'e2e/tests',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  // One worker on CI: the 50 ms command-menu timing budget fails when workers compete for 2 cores.
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173', trace: 'retain-on-failure' },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: 'npx vite --port 5173', url: 'http://localhost:5173', reuseExistingServer: true },
  projects: names.map((name) => ({
    name,
    use: { ...catalog[/** @type {keyof typeof catalog} */ (name)] },
  })),
});
