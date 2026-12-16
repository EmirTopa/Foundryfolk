import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  timeout: 95000,
  expect: { timeout: 30000 },
  use: {
    channel: 'chrome',
    launchOptions: { args: ['--disable-gpu'] },
    viewport: { width: 1280, height: 800 },
    baseURL: 'http://127.0.0.1:4174',
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4174 --strictPort',
    url: 'http://127.0.0.1:4174',
    reuseExistingServer: true,
  },
})
