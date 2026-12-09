import { defineConfig, devices } from '@playwright/test';

// Smoke on PR (Chromium), full on merge queue; WebKit/Firefox nightly (ci-cd.md stage 8).
export default defineConfig({
  testDir: 'e2e/tests',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173', trace: 'retain-on-failure' },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: 'npx vite --port 5173', url: 'http://localhost:5173', reuseExistingServer: true },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
