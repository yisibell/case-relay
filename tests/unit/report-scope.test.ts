import { markdown } from '../../scripts/frontmatter.ts'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, rm, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import {
  allowReportRequest,
  copyPublicAssets,
  reportEnvironment,
} from '../../.vitepress/shared/report-scope.ts'

test('开发服务保留共享入口，只允许当前环境的报告及附件', () => {
  const allowed = (url: string) => allowReportRequest(url, 'site', 'ft')
  for (const url of [
    '/site/reports/',
    '/site/reports/jira/',
    '/reports/batches/index.html',
    '/reports/env/ft/regression/CASE-0001.html',
    '/site/playwright-reports/ft/run/index.html',
    '/midscene-reports/ft/replay.html',
  ])
    assert.ok(allowed(url), url)
  for (const url of [
    '/site/reports/env/pre/jira/CASE-0001.html',
    '/reports/env/ft/../pre/screenshot.png',
    '/public/playwright-reports/pre/run/run.json',
    '/site/midscene-reports/%70re/replay.html?raw',
    '/@fs/D:/repo/docs/reports/env/pre/batches/run.md',
  ])
    assert.equal(allowed(url), false, url)
})

test('构建保留共享资源，隔离同名的 Playwright 和 Midscene 附件', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'case-relay-reports-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const out = join(root, 'dist')
  const foreign = reportEnvironment + '-other'
  const folders = ['playwright-reports', 'midscene-reports']
  for (const file of [
    'logo.svg',
    ...folders.flatMap((folder) =>
      [reportEnvironment, foreign].map(
        (env) => folder + '/' + env + '/run/index.html',
      ),
    ),
  ]) {
    const dest = join(root, 'public', file)
    await mkdir(dirname(dest), { recursive: true })
    await writeFile(dest, file)
  }
  await copyPublicAssets(root, out)
  assert.ok((await readdir(out)).includes('logo.svg'))
  for (const folder of folders) {
    assert.deepEqual(await readdir(join(out, folder)), [reportEnvironment])
    assert.deepEqual(
      await readdir(join(out, folder, reportEnvironment, 'run')),
      ['index.html'],
    )
  }
})

test('发布步骤引用的截图，排除其他环境及未引用的证据文件', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'case-relay-step-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const out = join(dir, 'dist')
  await mkdir(join(dir, 'public'))
  const folder = 'reports/env/' + reportEnvironment + '/jira/EX-1'
  const stem = 'CASE-0001_2026-12-22_064217_123abcde'
  const page = folder + '/' + stem + '.md'
  const assets = folder + '/assets/' + stem
  await mkdir(join(dir, assets), { recursive: true })
  for (const f of ['a.png', 'private.png', 'evidence.json'])
    await writeFile(join(dir, assets, f), 'fixture')
  await writeFile(
    join(dir, page),
    markdown({
      title: '用例',
      caseKey: 'jira/EX-1/CASE-0001',
      environment: reportEnvironment,
      site: 'demo',
      tool: 'Ego Lite',
      status: 'PASS',
      executedAt: '2026-12-22T06:42:17Z',
      steps: [
        {
          action: '检查',
          expected: '正常',
          actual: '正常',
          status: 'PASS',
          screenshot: './assets/' + stem + '/a.png',
        },
      ],
    }),
  )
  await copyPublicAssets(dir, out, [
    page,
    'reports/env/other/jira/EX-1/other.md',
  ])
  assert.deepEqual(await readdir(join(out, assets)), ['a.png'])
})
