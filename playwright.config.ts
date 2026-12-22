import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  timeout: 30_000,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4199', locale: 'en-US', timezoneId: 'Europe/London', viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' },
  webServer: { command: 'npx vite preview --port 4199 --strictPort', url: 'http://localhost:4199', reuseExistingServer: false },
})
