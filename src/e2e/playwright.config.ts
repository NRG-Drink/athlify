import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  forbidOnly: !!process.env.CI,
  // One journey waits for several toasts to disappear, which takes longer than the default.
  timeout: 90_000,
  workers: 1,
  // The first-run setup works once per database, so a retry could not repeat it.
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: process.env.E2E_BASE_URL,
    viewport: { width: 1440, height: 900 },
    locale: 'de-DE',
    timezoneId: 'Europe/Zurich',
    colorScheme: 'light',
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'accessibility-gate', testMatch: 'accessibility-gate.spec.ts' },
    { name: 'first-run-setup', testMatch: 'first-run-setup.spec.ts' },
    {
      name: 'journeys',
      testMatch: 'record-activity.spec.ts',
      dependencies: ['first-run-setup'],
    },
  ],
})
