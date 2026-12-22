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
    '/reports/ft/regression/CASE-0001.html',
    '/site/playwright-reports/ft/run/index.html',
    '/midscene-reports/ft/replay.html',
  ])
    assert.ok(allowed(url), url)
  for (const url of [
    '/site/reports/pre/jira/CASE-0001.html',
    '/reports/ft/../pre/screenshot.png',
    '/public/playwright-reports/pre/run/run.json',
    '/site/midscene-reports/%70re/replay.html?raw',
    '/@fs/D:/repo/docs/reports/pre/batches/run.md',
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
