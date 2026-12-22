import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests run against the production build served under /feedlens/, the same
 * subdirectory GitHub Pages uses, so path and routing mistakes surface here first.
 */
const PORT = 4173;
const baseURL = `http://localhost:${PORT}/feedlens/`;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : 6,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  // Font rendering differs between operating systems, so baselines are kept per platform.
  snapshotPathTemplate: '{testDir}/__screenshots__/{platform}/{testFileName}/{arg}{ext}',
  expect: {
    timeout: 7_000,
    toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled' },
  },
  use: {
    baseURL,
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', testIgnore: /visual/, use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', testIgnore: /visual/, use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', testIgnore: /visual/, use: { ...devices['Desktop Safari'] } },
    { name: 'visual', testMatch: /visual/, use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'npm run preview',
    url: baseURL,
    reuseExistingServer: !isCI,
    timeout: 60_000,
  },
});
