import { defineConfig, devices } from '@playwright/test';

// Chrome runs from the installed browser (channel), because Playwright's Chromium download is
// blocked in Nolan's region.
export default defineConfig({
  testDir: '.',
  forbidOnly: !!process.env['CI'],
  reporter: process.env['CI'] ? 'github' : 'list',
  use: { trace: 'retain-on-failure' },
  projects: [
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
  ],
  // Locally an already running server is reused, so stop dev servers of other branches first.
  webServer: [
    {
      // Not `npm run dev -w engine`: its --open would launch a browser. Not Vite's default 5173
      // either: a dev server of another project there would be reused and tested instead.
      command: 'npx vite dev --port 5199 --strictPort',
      cwd: '../engine',
      url: 'http://localhost:5199/dev/index.html',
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
