import { defineConfig, devices } from '@playwright/test';

// Chrome runs from the installed browser (channel), because Playwright's Chromium download is
// blocked in Nolan's region.
export default defineConfig({
  testDir: '.',
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? 'github' : 'list',
  use: { trace: 'retain-on-failure' },
  projects: [
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
  ],
  webServer: [
    {
      command: 'npx vite dev --port 5173 --strictPort',
      cwd: '../engine',
      url: 'http://localhost:5173/dev/index.html',
      reuseExistingServer: !process.env['CI'],
    },
    {
      command: 'npm start -w editor -- --port 4200',
      cwd: '..',
      url: 'http://localhost:4200',
      reuseExistingServer: !process.env['CI'],
      timeout: 180_000,
    },
  ],
});
