import { defineConfig } from '@playwright/test'
export default defineConfig({
  globalSetup: './tests/host.ts',
  testDir: './tests',
  testMatch: '**/*.browser.ts',
  outputDir: 'dist/browser-results',
  workers: 2,
  timeout: 60000,
  expect: { timeout: 3500 },
  use: { reducedMotion: 'reduce', serviceWorkers: 'block' },
})
