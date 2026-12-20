import {
  access,
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { JSONReport } from '@playwright/test/reporter'
import minimist from 'minimist'
import type { PlaywrightRun } from '../.vitepress/shared/playwright-report.ts'

const usage = '用法：pnpm reports:playwright'
const args = minimist(process.argv.slice(2), {
  boolean: 'help',
  unknown(argument) {
    throw new Error(`未知参数：${argument}\n${usage}`)
  },
})
if (args.help) {
  console.log(usage)
  process.exit(0)
}
if (args._.length) throw new Error(usage)

const root = fileURLToPath(new URL('../', import.meta.url))
const htmlReport = join(root, 'playwright-report')
const summary = join(root, 'test-results/playwright-summary.json')

if (!existsSync(summary) || !existsSync(join(htmlReport, 'index.html'))) {
  throw new Error('找不到完整的 Playwright 产物，请先运行 pnpm test:e2e。')
}

const report: JSONReport = JSON.parse(await readFile(summary, 'utf8'))
const project = report.config.projects[0]
if (!project || report.config.projects.length !== 1) {
  throw new Error('报告必须对应一个 Playwright 项目。')
}
const site = project.metadata?.site
const environment =
  project.metadata?.environment ??
  project.name.match(/^chromium-(Ft|Pre)$/)?.[1]
if (
  typeof environment !== 'string' ||
  !/^[a-z0-9-]+$/i.test(environment) ||
  (site !== undefined &&
    (typeof site !== 'string' || !/^[a-z0-9-]+$/i.test(site)))
) {
  throw new Error('报告缺少有效的站点或环境标识。')
}

const startedAt = new Date(report.stats.startTime).toISOString()
const suffix = site ? `${site}-${environment}` : environment
const id = `${startedAt.replaceAll(':', '-')}-${suffix.toLowerCase()}`
const run: PlaywrightRun = {
  id,
  site,
  environment,
  startedAt,
  passed: report.stats.expected,
  failed: report.stats.unexpected,
  flaky: report.stats.flaky,
  skipped: report.stats.skipped,
  errors: report.errors.length,
}
const published = join(root, 'docs/public/playwright-reports')
const target = join(published, id)
if (existsSync(target)) {
  await access(join(target, 'run.json'))
  console.log(`Playwright 报告已导出到 ${target}`)
} else {
  await mkdir(published, { recursive: true })
  const staging = await mkdtemp(join(root, '.playwright-export-'))
  try {
    await cp(htmlReport, staging, { recursive: true })
    await writeFile(
      join(staging, 'run.json'),
      JSON.stringify(run, null, 2) + '\n',
    )
    await rename(staging, target)
  } finally {
    await rm(staging, { recursive: true, force: true })
  }
  console.log(`已导出 Playwright 报告到 ${target}`)
}
