import { randomUUID } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolveTarget } from '../config/test-target.ts'
import { casePattern, plan } from './case-selection.ts'

type Plan = ReturnType<typeof plan>
type Result = 'PASS' | 'FAIL' | 'BLOCKED'
type Run = Omit<Plan, 'items'> & {
  id: string
  startedAt: string
  items: (Plan['items'][number] & { result?: Result; finishedAt?: string })[]
}

function save(path: string, content: string) {
  mkdirSync(dirname(path), { recursive: true })
  const tmp = path + '.' + randomUUID() + '.tmp'
  writeFileSync(tmp, content)
  renameSync(tmp, path)
}

function reportPath(run: Run, key: string) {
  return 'docs/reports/' + key + '_' + run.id + '.md'
}

function counts(items: Run['items']) {
  const totals = { PASS: 0, FAIL: 0, BLOCKED: 0, remaining: 0 }
  for (const item of items) totals[item.result ?? 'remaining']++
  return totals
}

function progress(run: Run) {
  const next = run.items.find((i) => !i.result)
  const totals = counts(run.items)
  return {
    id: run.id,
    site: run.target.site,
    environment: run.target.environment,
    total: run.items.length,
    completed: run.items.length - totals.remaining,
    ...totals,
    batch: next?.batch ?? null,
    batches: run.items.at(-1)!.batch,
    summary: 'docs/reports/batches/' + run.id + '.md',
  }
}

function summary(run: Run) {
  const p = progress(run)
  const lines = [
    '# 批量验收 · ' + run.id,
    '',
    '- 站点：' + p.site,
    '- 环境：' + p.environment,
    '- 执行时间：' + run.startedAt,
    `- 进度：${p.completed} / ${p.total}，${p.batch ? '当前第 ' + p.batch + ' 批' : '全部处理完毕'}`,
    `- 汇总：PASS ${p.PASS} · FAIL ${p.FAIL} · BLOCKED ${p.BLOCKED} · 待执行 ${p.remaining}`,
    '',
    '| 批次 | 总数 | PASS | FAIL | BLOCKED | 待执行 |',
    '| --- | ---: | ---: | ---: | ---: | ---: |',
  ]
  for (let i = 0; i < run.items.length; i += run.batchSize) {
    const batch = run.items.slice(i, i + run.batchSize)
    const c = counts(batch)
    lines.push(
      [
        '',
        batch[0].batch,
        batch.length,
        c.PASS,
        c.FAIL,
        c.BLOCKED,
        c.remaining,
        '',
      ].join('|'),
    )
  }
  lines.push(
    '',
    '## 用例明细',
    '',
    '| 批次 | 用例 | 状态 | 执行记录 |',
    '| --- | --- | --- | --- |',
  )
  for (const item of run.items) {
    const link = item.result
      ? '[查看报告](../' + item.key + '_' + run.id + '.md)'
      : '—'
    lines.push(
      `| ${item.batch} | [${item.key}](../../cases/${item.key}.md) | ${item.result ?? '待执行'} | ${link} |`,
    )
  }
  return lines.join('\n') + '\n'
}

function readResult(run: Run, key: string, path: string): Result {
  const text = readFileSync(path, 'utf8').replaceAll('\r\n', '\n')
  const [header, ...sections] = text.split(/^## +/m)
  const id = key.split('/').at(-1)!
  const field = (name: string) =>
    header
      .match(new RegExp('^- ' + name + '[：:][ \\t]*(.+)$', 'm'))?.[1]
      .replaceAll('`', '')
      .trim()
  if (
    field('站点') !== run.target.site ||
    field('环境') !== run.target.environment ||
    field('测试阶段') !== key.split('/')[0] ||
    !field('执行时间') ||
    sections.length !== 1 ||
    sections[0].split(/\s/)[0] !== id
  )
    throw new Error(
      '请核对报告中的站点、环境、阶段、执行时间和唯一用例标题：' + path,
    )
  const states = sections[0].match(/^- 状态[：:].*$/gm) ?? []
  const result = states[0]?.match(/^- 状态[：:]\s*(PASS|FAIL|BLOCKED)\s*$/)?.[1]
  if (
    states.length !== 1 ||
    (result !== 'PASS' && result !== 'FAIL' && result !== 'BLOCKED') ||
    !/^- 实际结果[：:][ \t]*\S/m.test(sections[0]) ||
    !/^- 证据[：:][ \t]*\S/m.test(sections[0])
  )
    throw new Error('请补全唯一状态、实际结果和证据或取证失败原因：' + path)
  return result
}

type Progress = ReturnType<typeof progress>
type Batch = Progress & {
  baseURL: string
  pending: (Run['items'][number] & { report: string; reportExists: boolean })[]
}
export function runCommand(
  root: string,
  args: string[],
): Plan | Batch | Progress | Progress[] {
  const [action, ...params] = args
  const dir = join(root, '.case-runs')
  if (action === 'plan' || action === 'start') {
    const selection = plan(root, params)
    if (action === 'plan') return selection
    const startedAt = new Date().toISOString()
    const id =
      startedAt.slice(0, 19).replaceAll(':', '').replace('T', '_') +
      '_' +
      randomUUID().slice(0, 8)
    const run: Run = { id, startedAt, ...selection }
    save(join(dir, id + '.json'), JSON.stringify(run, null, 2) + '\n')
    return show(run)
  }
  function load(id: string): Run {
    if (!/^\d{4}-\d{2}-\d{2}_\d{6}_[a-f0-9]{8}$/.test(id))
      throw new Error('无效的运行编号')
    const run: Run = JSON.parse(readFileSync(join(dir, id + '.json'), 'utf8'))
    if (
      run.id !== id ||
      !run.items.length ||
      run.items.some((i) => !casePattern.test(i.key)) ||
      !Number.isSafeInteger(run.batchSize) ||
      run.batchSize < 1
    )
      throw new Error('进度文件无效')
    return run
  }
  function show(run: Run) {
    const p = progress(run)
    save(join(root, p.summary), summary(run))
    return {
      ...p,
      baseURL: run.target.baseURL,
      pending: run.items
        .filter((i) => i.batch === p.batch && !i.result)
        .map((i) => {
          const report = reportPath(run, i.key)
          return { ...i, report, reportExists: existsSync(join(root, report)) }
        }),
    }
  }
  if (action === 'status' && !params.length)
    return existsSync(dir)
      ? readdirSync(dir)
          .filter((name) => name.endsWith('.json'))
          .sort()
          .reverse()
          .map((name) => progress(load(name.slice(0, -5))))
      : []
  if (
    !['status', 'resume', 'record'].includes(action) ||
    params.length !== (action === 'record' ? 2 : 1)
  )
    throw new Error(
      '用法：plan/start <选择条件> | status [运行编号] | resume <运行编号> | record <运行编号> <caseKey>',
    )
  const [id, key] = params
  const run = load(id)
  if (action === 'status') return progress(run)
  const target = resolveTarget(run.target.environment)
  if (target.site !== run.target.site || target.baseURL !== run.target.baseURL)
    throw new Error('目标站点或环境地址已变更，不能混用本轮结果')
  if (action === 'record') {
    const next = run.items.find((i) => !i.result)
    if (!next || next.key !== key)
      throw new Error('只能登记当前待执行用例：' + (next?.key ?? '本轮已结束'))
    next.result = readResult(run, key, join(root, reportPath(run, key)))
    next.finishedAt = new Date().toISOString()
    save(join(dir, id + '.json'), JSON.stringify(run, null, 2) + '\n')
  }
  return show(run)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    console.log(
      JSON.stringify(
        runCommand(
          fileURLToPath(new URL('../', import.meta.url)),
          process.argv.slice(2),
        ),
        null,
        2,
      ),
    )
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}
