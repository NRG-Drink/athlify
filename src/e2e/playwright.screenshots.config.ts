import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './screenshots',
  forbidOnly: !!process.env.CI,
  timeout: 90_000,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:8080',
    viewport: { width: 1440, height: 900 },
    serviceWorkers: 'block',
    locale: 'en-GB',
    timezoneId: 'Europe/Zurich',
    colorScheme: 'dark',
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    { name: 'account', testMatch: 'account.spec.ts' },
    { name: 'photos', testMatch: 'photos.spec.ts' },
    { name: 'capture', testMatch: 'capture.spec.ts', dependencies: ['photos'] },
  ],
})
