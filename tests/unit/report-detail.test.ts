import assert from 'node:assert/strict'
import { test } from 'node:test'
import { markdown, readFrontmatter } from '../../scripts/frontmatter.ts'
import { readReport } from '../../.vitepress/shared/report-detail.ts'
const fields = {
  caseKey: 'jira/EX-1/CASE-0001',
  title: '编辑',
  status: 'PASS',
  environment: 'ft',
  site: 'todomvc',
  executedAt: '2026-12-22T06:42:17.682Z',
  tool: 'Playwright',
  duration: 2674,
  reportUrl: '/playwright-reports/ft/run/index.html#?testId=x',
}
const path = fields.caseKey + '_2026-12-22_064217_682.md'
test('报告状态、耗时和附件只取自 Frontmatter', () => {
  const report = readReport(
    readFrontmatter(markdown(fields, '## CASE-9999 错误编号\n- 状态：FAIL')),
    path,
  )
  assert.equal(report.id, 'CASE-0001')
  assert.equal(report.status, 'PASS')
  assert.equal(report.duration, '2.67 s')
  assert.equal(report.actions[0].url, fields.reportUrl)
})
test('报告路径和附件环境必须与元数据一致', () => {
  assert.throws(() => readReport(fields, 'jira/EX-2/CASE-0001_run.md'))
  assert.throws(() => readReport({ ...fields, environment: 'pre' }, path))
})

test('步骤保留执行顺序并校验实际结果、截图范围和最终状态', () => {
  const base = { ...fields, tool: 'Ego Lite', reportUrl: undefined }
  const first = {
    action: '打开首页',
    expected: '出现列表',
    actual: '可见',
    status: 'PASS',
    screenshot: './assets/CASE-0001_2026-12-22_064217_682/before.png',
  }
  const second = {
    action: '保存标题',
    expected: '更新',
    actual: '未更新',
    status: 'FAIL',
  }
  const report = readReport(
    { ...base, steps: [first, second], status: 'FAIL' },
    path,
  )
  assert.deepEqual(
    report.steps.map((s) => s.status),
    ['PASS', 'FAIL'],
  )
  assert.equal(report.steps[0].screenshot, first.screenshot)
  for (const steps of [
    [],
    [first, second],
    [{ ...first, actual: '' }],
    [{ ...first, status: 'other' }],
    [{ ...first, screenshot: '../other.png' }],
    [
      {
        ...first,
        screenshot: first.screenshot.replace('before.png', '../other.png'),
      },
    ],
  ])
    assert.throws(() => readReport({ ...base, steps }, path))
})
