import { defineConfig, devices } from '@playwright/test'

const PORT = 3100

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 20_000 },
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop-chrome',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        viewport: { width: 1440, height: 1000 },
      },
    },
    {
      name: 'mobile-chrome',
      use: {
        ...devices['Pixel 7'],
        channel: 'chrome',
      },
    },
  ],
  webServer: [
    {
      command: 'node scripts/mock-provider.mjs',
      url: 'http://127.0.0.1:4010/v1/models',
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
      env: {
        MOCK_PROVIDER_PORT: '4010',
        MOCK_PROVIDER_LATENCY_MS: '650',
      },
    },
    {
      command: `npm run dev -- --port ${PORT}`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        VERITY_AI_PROVIDER: 'openai',
        VERITY_AI_MODEL: 'gpt-4.1-mini',
        VERITY_AI_API_KEY: 'mock-key',
        VERITY_AI_BASE_URL: 'http://127.0.0.1:4010/v1',
        VERITY_AI_TIMEOUT_MS: '30000',
        VERITY_RATE_LIMIT_MAX: '200',
        MOCK_PROVIDER_PORT: '4010',
      },
    },
  ],
})
