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

import { plan } from '../../scripts/cases/plan.ts'
import { runCommand } from '../../scripts/cases/run.ts'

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
        '\n---\n# ' +
        key.split('/').at(-1) +
        ' 测试\n',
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
  const select = (...args: string[]) => plan(root, args).items.map((i) => i.key)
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
  const run = await cmd('start', 'all', '--batch-size', '2')
  const { id } = run
  assert.equal(run.summary, `docs/reports/development/batches/${id}.md`)
  assert.equal(
    run.pending[0].report,
    `docs/reports/development/${run.pending[0].key}_${id}.md`,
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
    const { key, report } = current.pending[0]
    const record = () => cmd('record', id, key)
    const text = [
      '- 测试阶段：' + key.split('/')[0],
      '- 站点：' + run.site,
      '- 环境：' + run.environment,
      '- 执行时间：2026-12-21 UTC',
      '## ' + key.split('/').at(-1) + ' 测试',
      '- 状态：' + result,
      '- 实际结果：示例',
      '- 证据：测试快照',
    ].join('\n')
    write(report, text.replace('环境：', '环境：错误'))
    await assert.rejects(record)
    write(report, text.replace('证据：', '缺失：'))
    await assert.rejects(record)
    write(report, text)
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
