import { statSync } from 'node:fs'
import { execa } from 'execa'

function reportVersion(path: string) {
  return statSync(path, { bigint: true, throwIfNoEntry: false })?.mtimeNs
}

async function run() {
  const args = process.argv.slice(2)
  const preview = args.some((arg) => ['--list', '--help', '-h'].includes(arg))
  const files = [
    'test-results/playwright-summary.json',
    'playwright-report/index.html',
  ]
  const previous = files.map(reportVersion)
  const result = await execa('tsx', ['scripts/tests/e2e.ts', ...args], {
    env: { TEST_STAGE: 'regression', PLAYWRIGHT_HTML_OPEN: 'never' },
    stdio: 'inherit',
    reject: false,
  })
  process.exitCode = result.exitCode ?? 1
  if (preview) return

  // 启动失败时，磁盘上可能仍保留上一轮的产物。
  const complete = files.every((file, i) => {
    const version = reportVersion(file)
    return version !== undefined && version !== previous[i]
  })
  if (!complete) {
    console.error('本轮未生成完整的 Playwright 报告，已跳过导出。')
    process.exitCode ||= 1
    return
  }

  const report = await execa('tsx', ['scripts/reports/playwright.ts'], {
    stdio: 'inherit',
    reject: false,
  })
  process.exitCode ||= report.exitCode ?? 1
}

await run()
