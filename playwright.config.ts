import { defineConfig, devices } from '@playwright/test';

// Against `npm run preview`. One test at a time: they share a database and a mail capture.
export default defineConfig({
  testDir: 'tests/e2e', globalSetup: './tests/e2e/setup.ts', workers: 1, fullyParallel: false, retries: 0, timeout: 60_000, reporter: [['list']], outputDir: 'test-results',
  use: { baseURL: process.env.BASE ?? 'http://127.0.0.1:4540', screenshot: 'only-on-failure', launchOptions: { args: [] } },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 }, launchOptions: { args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] } } },
    { name: 'phone', use: { ...devices['Pixel 7'], launchOptions: { args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] } }, grepInvert: /@desktop/ },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, grep: /@smoke/ },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, grep: /@smoke/ },
  ],
});
