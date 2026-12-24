import { markdown } from '#@@/scripts/frontmatter.ts'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test, type TestContext } from 'node:test'
import { cleanReports, planCleanup } from '#@@/scripts/reports/retention.ts'

const policy = { maxReports: 1 }
const base = 'docs/reports/env/ft/'
const first = 'jira/EX-1/CASE-0001'
const second = 'jira/EX-2/CASE-0001'
function fixture(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'case-relay-clean-'))
  t.after(() => rmSync(root, { force: true, recursive: true }))
  function save(path: string, text = '') {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
    return path
  }
  function report(
    key: string,
    date: string,
    body = '',
    suffix = '',
    attachments = {},
  ) {
    return save(
      base + key + '_' + date + '_000000' + suffix + '.md',
      markdown(
        {
          ...attachments,
          title: '示例',
          tool: 'Ego',
          site: 'todomvc',
          environment: 'ft',
          caseKey: key,
          status: 'PASS',
          executedAt: date + 'T00:00:00Z',
          batchId: suffix ? date + '_000000' + suffix : undefined,
        },
        body,
      ),
    )
  }
  const plan = () => planCleanup(root, 'ft', policy)
  return { root, save, report, plan }
}

test('按完整 caseKey 保留最新记录，保护其他环境及被引用的历史报告', (t) => {
  const { save, report, plan, root } = fixture(t)
  const old = report(first, '2025-01-01')
  const middle = report(first, '2025-01-03')
  report(first, '2025-01-04')
  report(second, '2025-01-01')
  save(old.replace('/ft/', '/pre/'), '- 环境：pre')
  assert.deepEqual(plan(), [old, middle])
  save('docs/guide/example.md', '[记录](../' + old.slice(5) + ')')
  assert.deepEqual(plan(), [middle])
  assert.throws(() => planCleanup(root, 'ft', { ...policy, maxReports: 0 }))
  assert.throws(() => planCleanup(root, '../ft', policy))
})

test('已登记的单条报告按上限清理，缺少汇总的批次仍受保护', (t) => {
  const { report, plan } = fixture(t)
  const old = report(first, '2025-01-01', '', '_123abcde', { singleCase: true })
  report(first, '2025-01-02', '', '_123abcde')
  report(first, '2025-01-03')
  assert.deepEqual(plan(), [old])
})

test('未完成或部分保留的批次整体保留，全部满足条件才清理', (t) => {
  const { save, report, plan } = fixture(t)
  const suffix = '_123abcde'
  const a = report(first, '2025-01-01', '', suffix)
  const b = report(second, '2025-01-01', '', suffix)
  report(first, '2025-01-02')
  const path = base + 'batches/2025-01-01_000000' + suffix + '.md'
  const header = (completed: number) =>
    markdown({
      environment: 'ft',
      executedAt: '2025-01-01T00:00:00Z',
      batchId: '2025-01-01_000000' + suffix,
      total: 2,
      completed,
    })
  save(path, header(2))
  assert.deepEqual(plan(), [])
  report(second, '2025-01-02')
  assert.deepEqual(plan(), [path, a, b].sort())
  save(path, header(1))
  assert.deepEqual(plan(), [])
  save(path, header(2))
  save(b, '写入中')
  assert.deepEqual(plan(), [])
})

test('开发环境保留 5 份，其他环境默认保留 10 份，无时间限制', (t) => {
  const { report, root } = fixture(t)
  const all = Array.from({ length: 12 }, (_, i) =>
    report(first, '2025-01-' + String(i + 1).padStart(2, '0')),
  )
  for (const [env, limit] of [
    ['development', 5],
    ['default', 10],
  ] as const) {
    const { reports } = JSON.parse(
      readFileSync('config/env/' + env + '.json', 'utf8'),
    )
    assert.deepEqual(reports, { maxReports: limit })
    assert.deepEqual(planCleanup(root, 'ft', reports), all.slice(0, -limit))
  }
})

test('已完成批次逐条清理，保留汇总和仍有效的明细链接', (t) => {
  const { report, root, save } = fixture(t)
  const suffix = '_123abcde'
  const a = report(first, '2025-01-01', '', suffix)
  const b = report(second, '2025-01-01', '', suffix)
  report(first, '2025-01-02')
  const header = markdown({
    environment: 'ft',
    executedAt: '2025-01-01T00:00:00Z',
    batchId: '2025-01-01_000000' + suffix,
    total: 2,
    completed: 2,
  })
  const link = (file: string) =>
    '[查看报告](../' + file.slice(base.length) + ')'
  const path = save(
    base + 'batches/2025-01-01_000000' + suffix + '.md',
    header + link(a) + ' ' + link(b),
  )
  const summary = () => readFileSync(join(root, path), 'utf8')
  cleanReports(root, 'ft', policy, true)
  assert.ok(summary().includes(link(a)))
  cleanReports(root, 'ft', policy, false)
  assert.equal(summary(), header + '已清理 ' + link(b))
  assert.ok(!existsSync(join(root, a)))
  assert.ok(existsSync(join(root, b)))
  report(second, '2025-01-02')
  assert.deepEqual(planCleanup(root, 'ft', policy), [path, b].sort())
})

test('清理命令按环境覆盖配置，预览、参数冲突和全环境执行互不干扰', (t) => {
  const { root, save, report } = fixture(t)
  save('config/default.json', JSON.stringify({ reports: policy }))
  save('config/ft.json', '{}')
  save('config/qa-blue.json', JSON.stringify({ reports: { maxReports: 2 } }))
  const old = report(first, '2020-01-01')
  report(first, '2020-01-02')
  const other = old.replace('/ft/', '/qa-blue/')
  for (const path of [other, other.replace('01-01', '01-02')]) {
    save(
      path,
      markdown({
        caseKey: first,
        environment: 'qa-blue',
        executedAt: '2020-01-01T00:00:00Z',
        status: 'PASS',
      }),
    )
  }
  const run = (...args: string[]) =>
    spawnSync(
      process.execPath,
      [
        '--import',
        import.meta.resolve('tsx'),
        join(process.cwd(), 'scripts/reports/clean.ts'),
        ...args,
      ],
      {
        cwd: root,
        encoding: 'utf8',
        env: {
          ...process.env,
          TSX_TSCONFIG_PATH: join(process.cwd(), 'tsconfig.json'),
          NODE_CONFIG_DIR: join(root, 'config'),
          NODE_ENV: 'ft',
          NODE_CONFIG: undefined,
        },
      },
    )
  const preview = run('--env', 'ft', '--dry-run')
  assert.equal(preview.status, 0, preview.stderr)
  assert.ok(preview.stdout.includes(old))
  assert.notEqual(run('--env', 'ft', '--all').status, 0)
  assert.ok(existsSync(join(root, old)))
  const result = run('--all')
  assert.equal(result.status, 0, result.stderr)
  assert.ok(result.stdout.includes('[qa-blue] 清理 0'))
  assert.ok(existsSync(join(root, other)))
  assert.ok(!existsSync(join(root, old)))
})

test('预览不写盘，清理超限截图和回放，保留共享 Playwright 附件', (t) => {
  const { save, report, root } = fixture(t)
  const link = (id: string) =>
    `<a :href="withBase('/playwright-reports/ft/${id}/index.html#?testId=x')">报告</a>`
  const old = report(first, '2020-01-01', link('shared'), '', {
    reportUrl: '/playwright-reports/ft/expired/index.html#?testId=x',
    replayUrl: '/midscene-reports/ft/old.html',
  })
  const latest = report(first, '2020-01-02', '', '', {
    reportUrl: '/playwright-reports/ft/shared/index.html#?testId=y',
  })
  const assets = dirname(old) + '/assets/CASE-0001_2020-01-01_000000/'
  const shot = save(assets + 'image.png')
  const evidence = save(assets + 'evidence.json', '{}')
  const replay = save('docs/public/midscene-reports/ft/old.html')
  const pw = 'docs/public/playwright-reports/ft/'
  for (const id of ['shared', 'expired']) {
    save(
      pw + id + '/run.json',
      JSON.stringify({
        id,
        environment: 'ft',
        startedAt: '2020-01-01T00:00:00Z',
      }),
    )
    save(pw + id + '/index.html')
  }
  const removed = [
    old,
    shot,
    evidence,
    replay,
    pw + 'expired/index.html',
    pw + 'expired/run.json',
  ]
  cleanReports(root, 'ft', policy, true)
  for (const file of removed) assert.ok(existsSync(join(root, file)))
  cleanReports(root, 'ft', policy, false)
  for (const file of removed) assert.ok(!existsSync(join(root, file)), file)
  for (const file of [latest, pw + 'shared/index.html', pw + 'shared/run.json'])
    assert.ok(existsSync(join(root, file)), file)
  assert.deepEqual(planCleanup(root, 'ft', policy), [])
})
