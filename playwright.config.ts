import { defineConfig, devices } from '@playwright/test'

import siteConfig from './config/test-sites.json' with { type: 'json' }

const sites: Record<string, Record<string, string>> = siteConfig
const site = process.env.TEST_SITE ?? 'todomvc'
const environment = process.env.TEST_ENV ?? 'demo'
const environments = Object.hasOwn(sites, site) ? sites[site] : undefined
const baseURL =
  environments && Object.hasOwn(environments, environment)
    ? environments[environment]
    : undefined
if (!baseURL) {
  throw new Error(`未配置测试目标 ${site}/${environment}`)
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
    ? { username, password, origin: new URL(baseURL).origin }
    : undefined

export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['json', { outputFile: 'test-results/playwright-summary.json' }],
  ],
  use: {
    baseURL,
    httpCredentials,
    locale: 'en-US',
    // Network traces can contain the Authorization header.
    trace: httpCredentials ? 'off' : 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: `chromium-${site}-${environment}`,
      testDir: `./tests/e2e/${site}`,
      metadata: { site, environment },
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})
