import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests run against the production build served under /feedlens/, the same
 * subdirectory GitHub Pages uses, so path and routing mistakes surface here first.
 *
 * The address is spelled out and the port is not Vite's usual one. "localhost" can mean two
 * addresses, and with another project's server on the second one, browsers may end up there.
 */
const HOST = '127.0.0.1';
const PORT = 46273;
const baseURL = `http://${HOST}:${PORT}/feedlens/`;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : '25%',
  // CI has no graphics card. WebKit needs almost a minute there for the longest tests.
  timeout: isCI ? 120_000 : 60_000,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  // Text looks slightly different on every operating system, so each has its own screenshots.
  snapshotPathTemplate: '{testDir}/__screenshots__/{platform}/{testFileName}/{arg}{ext}',
  expect: {
    timeout: 10_000,
    // Strict enough to notice a badge that moved by a pixel or a slightly different gray.
    toHaveScreenshot: { maxDiffPixelRatio: 0.0005, threshold: 0.04, animations: 'disabled' },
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
    command: `npm run preview -- --host ${HOST} --port ${PORT} --strictPort`,
    url: baseURL,
    reuseExistingServer: !isCI,
    timeout: 60_000,
  },
});
