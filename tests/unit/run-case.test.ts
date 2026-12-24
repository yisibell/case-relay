import { markdown } from '#@@/scripts/frontmatter.ts'
import assert from 'node:assert/strict'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test, type TestContext } from 'node:test'

import { plan } from '#@@/scripts/cases/plan.ts'
import { runCommand } from '#@@/scripts/cases/run.ts'

function fixture(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'case-relay-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  function write(file: string, text: string) {
    const path = join(root, file)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, text)
  }
  function add(key: string, tags = '[新增]') {
    write(
      'docs/cases/' + key + '.md',
      '---\ncategory: tasks\ntags: ' +
        tags +
        '\ntitle: 测试\nenvironments: [development]\n---\n## 自定义场景\n',
    )
  }
  add('jira/TODO-1/CASE-0001', '\n  - 编辑\n  - 冒烟')
  add('jira/TODO-2/CASE-0001')
  add('regression/tasks/edit/CASE-0002', '[编辑]')
  add('regression/tasks/edit/CASE-0003')
  return { root, add, write }
}
test('选择器组合、完整路径去重与同号歧义', (t) => {
  const { root } = fixture(t)
  const select = (...args: string[]) =>
    plan(root, args, 'development').items.map((i) => i.key)
  assert.equal(select('all').length, 4)
  assert.deepEqual(
    select('--stage', 'jira', '--tag', '编辑', '--category', 'tasks'),
    ['jira/TODO-1/CASE-0001'],
  )
  assert.equal(select('regression', '--tag', '编辑', '--tag', '新增').length, 2)
  assert.deepEqual(
    select(
      'CASE-0003',
      'CASE-0002',
      'docs/cases/regression/tasks/edit/CASE-0003.md',
    ),
    select('regression/tasks/edit'),
  )
  assert.deepEqual(select('TODO-2'), ['jira/TODO-2/CASE-0001'])
  assert.throws(() => select('CASE-0001'), /编号不唯一/)
  for (const args of [
    [],
    ['--category', '不存在'],
    ['all', '--batch-size', '0'],
    ['--stage', 'unknown'],
    ['CASE-0002', 'CASE-0999'],
  ])
    assert.throws(() => select(...args))
  assert.equal(existsSync(join(root, '.case-runs')), false)
})
test('平台筛选支持双端，省略平台保留未标注用例，每条只执行一次', (t) => {
  const { root, write } = fixture(t)
  const a = 'jira/TODO-1/CASE-0001'
  const b = 'jira/TODO-2/CASE-0001'
  const set = (key: string, platforms: unknown) =>
    write(
      'docs/cases/' + key + '.md',
      markdown({ title: '测试', tags: ['编辑'], platforms }),
    )
  set(a, ['pc', 'mb'])
  set(b, ['mb'])
  const select = (...args: string[]) => plan(root, args, 'development').items
  assert.deepEqual(
    select('all').map((i) => i.platform),
    ['pc', 'mb', undefined, undefined],
  )
  assert.deepEqual(
    select('--platform', 'mb').map((i) => i.platform),
    ['mb', 'mb'],
  )
  assert.deepEqual(
    select('CASE-0001', '--tag', '编辑', '--platform', 'pc').map((i) => i.key),
    [a],
  )
  assert.throws(() => select('regression', '--platform', 'pc'))
  assert.throws(() => select('--platform', 'mobile'), /platform/)
  assert.throws(
    () => select('--platform', 'pc', '--platform', 'mb'),
    /platform/,
  )
  for (const invalid of ['pc', ['other']]) {
    set(b, invalid)
    assert.throws(() => select('all'), /platforms/)
  }
})

test('按环境跳过受限用例后再分批，指定不适用的用例时提示原因', async (t) => {
  const { root, write } = fixture(t)
  const key = 'jira/TODO-1/CASE-0001'
  write('docs/cases/' + key + '.md', markdown({ title: '通用' }))
  const other = 'jira/TODO-2/CASE-0001'
  write(
    'docs/cases/' + other + '.md',
    markdown({ title: '仅限测试', environments: ['ft'] }),
  )
  const selection = plan(root, ['all', '--batch-size', '2'], 'development')
  assert.deepEqual(selection.skipped, [other])
  assert.deepEqual(
    selection.items.map((i) => i.batch),
    [1, 1, 2],
  )
  assert.throws(() => plan(root, [other], 'pre'), /不适用于环境 pre/)
  assert.equal(plan(root, ['all'], 'qa-blue').items.length, 1)
  const run = await runCommand(root, ['start', 'all'], async () => ({
    site: 'example',
    environment: 'ft',
    baseURL: 'https://example.com/',
  }))
  assert.ok('pending' in run)
  assert.equal(run.batches, 1)
  assert.equal(run.report, null)
  assert.ok(run.summary && existsSync(join(root, run.summary)))
  assert.deepEqual(
    run.pending.map((i) => i.key),
    [key, other],
  )
})

test('筛选后只剩单条时，启动、续跑和登记都不生成汇总', async (t) => {
  const { root, write } = fixture(t)
  write(
    'docs/cases/jira/TODO-2/CASE-0001.md',
    markdown({ title: '其他环境', environments: ['ft'] }),
  )
  const cmd = (...args: string[]) =>
    runCommand(root, args, async () => ({
      site: 'example',
      environment: 'development',
      baseURL: 'https://example.com/',
    }))
  const run = await cmd('start', 'jira')
  assert.ok('pending' in run)
  const { id, site, environment } = run
  const { key, report } = run.pending[0]
  assert.equal(run.summary, null)
  assert.equal(run.report, report)
  await cmd('resume', id)
  const body = '## 补充说明\n\n保留原文'
  write(
    report,
    markdown(
      {
        site,
        environment,
        batchId: id,
        caseKey: key,
        title: '测试',
        tool: 'Ego',
        status: 'PASS',
        executedAt: '2026-12-21T00:00:00Z',
        actualResult: '结果',
        evidence: '截图',
        steps: [
          { action: '打开', expected: '可见', actual: '可见', status: 'PASS' },
        ],
      },
      body,
    ),
  )
  for (const result of [
    await cmd('record', id, key),
    await cmd('status', id),
    await cmd('resume', id),
  ]) {
    assert.ok('summary' in result)
    assert.equal(result.summary, null)
    assert.equal(result.report, report)
    assert.equal(result.completed, 1)
  }
  const saved = readFileSync(join(root, report), 'utf8')
  assert.match(saved, /singleCase: true/)
  assert.ok(saved.includes(body))
  assert.ok(!existsSync(join(root, 'docs/reports/env/development/batches')))
})

test('批次切换、中断恢复、逐条校验和汇总', async (t) => {
  const { root, write, add } = fixture(t)
  const getTarget = async () => ({
    site: 'example',
    environment: 'development',
    baseURL: 'https://example.com/',
  })
  const cmd = async (...args: string[]) => {
    const result = await runCommand(root, args, getTarget)
    if (!('pending' in result)) throw new Error('缺少当前批次')
    return result
  }
  write(
    'docs/cases/jira/TODO-1/CASE-0001.md',
    markdown({ title: '测试', platforms: ['mb'] }),
  )
  const run = await cmd('start', 'all', '--batch-size', '2')
  const { id } = run
  assert.equal(run.summary, `docs/reports/env/development/batches/${id}.md`)
  assert.equal(
    run.pending[0].report,
    `docs/reports/env/development/${run.pending[0].key}_${id}.md`,
  )
  assert.equal(run.batches, 2)
  assert.equal(run.pending.length, 2)
  add('regression/tasks/edit/CASE-0099')
  const results = ['PASS', 'FAIL', 'BLOCKED', 'PASS']
  for (const [i, result] of results.entries()) {
    const current = await cmd('resume', id)
    assert.equal(current.total, 4)
    assert.equal(current.batch, Math.floor(i / 2) + 1)
    assert.equal(current.completed, i)
    const { key, report, platform } = current.pending[0]
    if (i === 0) assert.equal(platform, 'mb')
    const record = () => cmd('record', id, key)
    const fields = {
      platform,
      site: run.site,
      environment: run.environment,
      batchId: id,
      caseKey: key,
      title: '测试',
      tool: 'Ego',
      status: result,
      executedAt: '2026-12-21T00:00:00Z',
      actualResult: '示例',
      evidence: '测试快照',
      steps: [
        {
          action: '打开页面',
          expected: '内容可见',
          actual: '实际观察',
          status: result,
        },
      ],
    }
    for (const invalid of [
      { platform: 'other' },
      ...(platform ? [{ platform: 'pc' }, { platform: undefined }] : []),
      { environment: '错误' },
      { caseKey: key + '1' },
      { batchId: 'other' },
      { evidence: '' },
      { steps: undefined },
      {
        steps: [
          {
            ...fields.steps[0],
            screenshot:
              './assets/' + key.split('/').at(-1) + '_' + id + '/missing.png',
          },
        ],
      },
      { status: 'UNKNOWN' },
    ]) {
      write(report, markdown({ ...fields, ...invalid }))
      await assert.rejects(record)
    }
    write(
      report,
      markdown(fields, '## 任意标题\n\n- 状态：FAIL\n\n## 证据附件\n'),
    )
    assert.equal((await cmd('resume', id)).pending[0].reportExists, true)
    assert.equal((await record()).completed, i + 1)
    await assert.rejects(record)
  }
  const final = await cmd('resume', id)
  assert.equal(final.batch, null)
  assert.deepEqual(
    [final.PASS, final.FAIL, final.BLOCKED, final.remaining],
    [2, 1, 1, 0],
  )
  assert.equal(
    readFileSync(join(root, run.summary), 'utf8').match(/查看报告/g)?.length,
    4,
  )
  await assert.rejects(cmd('resume', '../invalid'), /无效的运行编号/)
})
