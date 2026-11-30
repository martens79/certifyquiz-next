import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: ['reset-password.spec.ts'],
  workers: 1,
  timeout: 90000,
  expect: { timeout: 20000 },
  outputDir: '.tmp/reset-password-results',
  use: { baseURL: process.env.E2E_BASE_URL || 'http://127.0.0.1:3397', serviceWorkers: 'block', trace: 'off' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  reporter: [['list']],
});
