import { defineConfig, devices } from '@playwright/test'

const chrome = devices['Desktop Chrome']

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: true,
  retries: 0,
  use: {
    ...chrome,
    viewport: { width: 1920, height: 1080 },
  },
  projects: [
    { name: 'tizen', use: { baseURL: 'http://127.0.0.1:5173' } },
    { name: 'webos', use: { baseURL: 'http://127.0.0.1:5174' } },
  ],
  webServer: [
    {
      command: 'npm run dev:tizen',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'npm run dev:webos',
      url: 'http://127.0.0.1:5174',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
})
