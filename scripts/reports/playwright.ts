import { markdown, readFrontmatter } from '../frontmatter.ts'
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
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { JSONReport } from '@playwright/test/reporter'
import minimist from 'minimist'
import { validName } from '../../config/test-target.ts'
import type { PlaywrightRun } from '../../.vitepress/shared/playwright-report.ts'

const usage = '用法：pnpm reports:playwright'

async function run() {
  const args = minimist(process.argv.slice(2), {
    boolean: 'help',
    unknown(argument) {
      throw new Error(`未知参数：${argument}\n${usage}`)
    },
  })
  if (args.help) {
    console.log(usage)
    return
  }
  if (args._.length) throw new Error(usage)

  const root = fileURLToPath(new URL('../../', import.meta.url))
  const htmlReport = join(root, 'playwright-report')
  const summary = join(root, 'test-results/playwright-summary.json')

  if (!existsSync(summary) || !existsSync(join(htmlReport, 'index.html'))) {
    throw new Error('找不到完整的 Playwright 产物，请先运行 pnpm test:e2e。')
  }

  const report: JSONReport = JSON.parse(await readFile(summary, 'utf8'))
  const { site, environment } = report.config.metadata
  if (!validName(site) || !validName(environment))
    throw new Error('Playwright 报告缺少有效的站点名称或环境。')
  type Suite = JSONReport['suites'][number]
  function collect(suite: Suite): Suite['specs'] {
    return [...suite.specs, ...(suite.suites ?? []).flatMap(collect)]
  }
  const stages = new Set<'jira' | 'regression'>()
  const cases = report.suites.flatMap(collect).flatMap((spec) =>
    spec.tests.map((test) => {
      const key = test.annotations.find(
        (a) => a.type === 'caseKey',
      )?.description
      if (
        !key ||
        !/^(jira\/[A-Z][A-Z0-9_]*-\d+|regression\/[a-z0-9-]+\/[a-z0-9-]+)\/CASE-\d{4,}$/.test(
          key,
        )
      )
        throw new Error('缺少有效的 caseKey：' + spec.title)
      stages.add(key.startsWith('jira/') ? 'jira' : 'regression')
      return {
        key,
        test,
        testId: spec.id,
        testLocation: spec.file.replaceAll('\\', '/') + ':' + spec.line,
      }
    }),
  )
  const startedAt = new Date(report.stats.startTime).toISOString()
  const suffix = `${site}-${environment}`.replaceAll(' ', '-')
  const id = `${startedAt.replaceAll(':', '-')}-${suffix.toLowerCase()}`
  const reportRun: PlaywrightRun = {
    id,
    stages: [...stages],
    site,
    environment,
    startedAt,
    passed: report.stats.expected,
    failed: report.stats.unexpected,
    flaky: report.stats.flaky,
    skipped: report.stats.skipped,
    errors: report.errors.length,
  }
  const published = join(root, 'docs/public/playwright-reports', environment)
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
        JSON.stringify(reportRun, null, 2) + '\n',
      )
      await rename(staging, target)
    } finally {
      await rm(staging, { recursive: true, force: true })
    }
    console.log(`已导出 Playwright 报告到 ${target}`)
  }

  for (const { key, test, testId, testLocation } of cases) {
    const result = test.results.at(-1)
    if (!result || result.status === 'skipped') continue
    const status =
      test.status === 'flaky'
        ? 'FLAKY'
        : result.status === 'passed'
          ? 'PASS'
          : result.status === 'interrupted'
            ? 'BLOCKED'
            : 'FAIL'
    const folder = join(root, 'docs/reports/env', environment, dirname(key))
    const caseId = key.split('/').at(-1)!
    const caseFile = join(root, 'docs/cases', key + '.md')
    const { title } = readFrontmatter(await readFile(caseFile, 'utf8'))
    if (typeof title !== 'string' || !title.trim())
      throw new Error('缺少用例标题：' + key)
    const time = new Date(result.startTime).toISOString()
    const filename =
      caseId +
      '_' +
      time.slice(0, 10) +
      '_' +
      time.slice(11, 23).replaceAll(':', '').replace('.', '_') +
      '.md'
    await mkdir(folder, { recursive: true })
    await writeFile(
      join(folder, filename),
      markdown({
        title,
        caseKey: key,
        site,
        environment,
        executedAt: time,
        tool: 'Playwright',
        testLocation,
        failureReason:
          status === 'BLOCKED'
            ? 'Playwright 执行中断'
            : status === 'FAIL'
              ? result.status === 'timedOut'
                ? '执行超时，请查看 Playwright 报告。'
                : '测试未通过，请查看 Playwright 报告中的错误详情。'
              : undefined,
        status,
        attempts: test.results.length,
        duration: result.duration,
        reportUrl:
          '/playwright-reports/' +
          environment +
          '/' +
          id +
          '/index.html#?testId=' +
          testId,
      }),
    )
  }
}

await run()
