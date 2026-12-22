import { defineConfig, devices } from '@playwright/test'

const PORT = __PREVIEW_PORT__

export default defineConfig({
  testDir: './test',
  testMatch: ['e2e/**/*.spec.ts', 'visual/**/*.spec.ts'],
  snapshotPathTemplate: '{testDir}/visual/__screenshots__/{projectName}/{arg}{ext}',
  retries: process.env.CI ? 2 : 0,
  use: { baseURL: `http://localhost:${PORT}` },
  expect: { toHaveScreenshot: { animations: 'disabled', caret: 'hide', scale: 'css', timeout: 60_000 } },
  webServer: {
    command: 'npm run preview',
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'safari', use: { ...devices['Desktop Safari'] } },
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
  ],
})
