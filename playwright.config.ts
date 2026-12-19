import { defineConfig, devices } from '@playwright/test'

const environments = {
  Ft: 'https://ft-nuxt.jjshouse.com',
  Pre: 'https://p.jjshouse.com',
}

const target = process.env.TEST_ENV ?? 'Ft'
if (target !== 'Ft' && target !== 'Pre') {
  throw new Error(`TEST_ENV 必须为 Ft 或 Pre，当前值为 ${target}`)
}

const username = process.env.PLAYWRIGHT_HTTP_USERNAME
const password = process.env.PLAYWRIGHT_HTTP_PASSWORD
if (Boolean(username) !== Boolean(password)) {
  throw new Error(
    'PLAYWRIGHT_HTTP_USERNAME 和 PLAYWRIGHT_HTTP_PASSWORD 必须同时提供',
  )
}
const httpCredentials =
  username && password
    ? { username, password, origin: environments[target] }
    : undefined

export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: environments[target],
    httpCredentials,
    locale: 'en-US',
    // Network traces can contain the Authorization header.
    trace: httpCredentials ? 'off' : 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: `chromium-${target}`, use: { ...devices['Desktop Chrome'] } },
  ],
})
