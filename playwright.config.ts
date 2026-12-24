import { defineConfig, devices } from '@playwright/test'

import { resolveTarget } from '#@@/config/test-target.ts'

const { site, environment, baseURL } = resolveTarget()

// 只在主进程打印，避免重复输出或干扰 JSON 报告。
if (process.env.TEST_WORKER_INDEX === undefined)
  console.error(`站点 ${site} · 环境 ${environment} · 入口 ${baseURL}`)

const stage = process.env.TEST_STAGE
if (stage && stage !== 'jira' && stage !== 'regression')
  throw new Error('TEST_STAGE 仅支持 jira 或 regression')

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
    ...devices['Desktop Chrome'],
    channel: process.env.PLAYWRIGHT_CHANNEL,
    baseURL,
    httpCredentials,
    locale: 'en-US',
    // Network traces can contain the Authorization header.
    trace: httpCredentials ? 'off' : 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  grep: stage ? new RegExp('\\[' + stage + '/') : undefined,
  metadata: { site, environment },
})
