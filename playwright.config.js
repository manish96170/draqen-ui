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
  // One worker on CI: workers competing for 2 cores skew the in-page timing of the command-menu reopen test.
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173', trace: 'retain-on-failure' },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: 'npx vite --port 5173', url: 'http://localhost:5173', reuseExistingServer: true },
  projects: [
    ...names.map((name) => ({
      name,
      testIgnore: /\.mobile\.spec\.js$/,
      use: { ...catalog[/** @type {keyof typeof catalog} */ (name)] },
    })),
    // Phone smoke (F26-U23): chromium with a Pixel 7 viewport and touch, so `pointer: coarse` applies. Only where
    // chromium is selected: the cross-browser job (E2E_BROWSERS=firefox,webkit) installs no chromium.
    ...(names.includes('chromium')
      ? [{ name: 'mobile', testMatch: /\.mobile\.spec\.js$/, use: { ...devices['Pixel 7'] } }]
      : []),
  ],
});
