import { statSync } from 'node:fs'
import { execa } from 'execa'
import minimist from 'minimist'

function reportVersion(path: string) {
  return statSync(path, { bigint: true, throwIfNoEntry: false })?.mtimeNs
}

async function run() {
  const argv = process.argv.slice(2)
  const {
    'build-docs': buildDocs,
    env,
    list,
    help,
  } = minimist(argv, {
    boolean: ['build-docs', 'list', 'help'],
    alias: { help: 'h' },
    string: 'env',
  })
  if (env !== undefined && (typeof env !== 'string' || !env))
    throw new Error('请用 --env 指定一个环境')

  // 仅移除构建开关，保留 Playwright 参数的顺序和重复值。
  const args = argv.filter((arg) => !/^--(?:no-)?build-docs(?:=|$)/.test(arg))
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
  if (list || help) return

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
  if (!buildDocs || report.exitCode !== 0) return

  // 断言失败也要构建本轮报告，同时保留回归的失败状态。
  const build = await execa(
    'pnpm',
    ['docs:build', ...(env ? ['--env', env] : [])],
    {
      stdio: 'inherit',
      reject: false,
    },
  )
  process.exitCode ||= build.exitCode ?? 1
}

await run()
