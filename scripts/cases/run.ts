import { readReport } from '#@/shared/report-detail.ts'
import { markdown, readFrontmatter } from '#@@/scripts/frontmatter.ts'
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
import minimist from 'minimist'
import type { resolveTarget } from '#@@/config/test-target.ts'
import { casePattern, plan } from '#@@/scripts/cases/plan.ts'

type Target = ReturnType<typeof resolveTarget>
type Plan = ReturnType<typeof plan> & { target: Target }
type Result = 'PASS' | 'FAIL' | 'BLOCKED'
type Run = Omit<Plan, 'items'> & {
  id: string
  startedAt: string
  items: (Plan['items'][number] & { result?: Result; finishedAt?: string })[]
}

function runFile(root: string, id: string) {
  if (!/^\d{4}-\d{2}-\d{2}_\d{6}_[a-f0-9]{8}$/.test(id))
    throw new Error('无效的运行编号')
  return join(root, '.case-runs', id + '.json')
}

function save(path: string, content: string) {
  mkdirSync(dirname(path), { recursive: true })
  const tmp = path + '.' + randomUUID() + '.tmp'
  writeFileSync(tmp, content)
  renameSync(tmp, path)
}

function reportPath(run: Run, key: string) {
  return `docs/reports/env/${run.target.environment}/${key}_${run.id}.md`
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
    platform: run.platform,
    environment: run.target.environment,
    total: run.items.length,
    skipped: run.skipped ?? [],
    completed: run.items.length - totals.remaining,
    ...totals,
    batch: next?.batch ?? null,
    batches: run.items.at(-1)!.batch,
    summary:
      run.items.length > 1
        ? `docs/reports/env/${run.target.environment}/batches/${run.id}.md`
        : null,
    report: run.items.length === 1 ? reportPath(run, run.items[0].key) : null,
  }
}

function summary(run: Run) {
  const p = progress(run)
  const lines = [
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
      `| ${item.batch} | [${item.key}](../../../../cases/${item.key}.md) | ${item.result ?? '待执行'} | ${link} |`,
    )
  }
  return markdown(
    {
      title: '批量验收 · ' + run.id,
      batchId: run.id,
      platform: run.platform,
      site: p.site,
      environment: p.environment,
      executedAt: run.startedAt,
      completed: p.completed,
      total: p.total,
      batch: p.batch,
      ...counts(run.items),
    },
    lines.join('\n') + '\n',
  )
}

function readResult(
  run: Run,
  item: Run['items'][number],
  path: string,
): Result {
  const { key, platform } = item
  const source = readFileSync(path, 'utf8')
  const fields = readFrontmatter(source)
  const m = readReport(fields, key + '_' + run.id + '.md')
  if (
    m.site !== run.target.site ||
    m.environment !== run.target.environment ||
    m.caseKey !== key ||
    fields.batchId !== run.id ||
    (fields.singleCase !== undefined &&
      fields.singleCase !== (run.items.length === 1)) ||
    [m.actualResult, m.evidence].some((v) => typeof v !== 'string' || !v.trim())
  )
    throw new Error(
      '请核对报告 Frontmatter 的标题、工具、站点、环境、用例、批次、时间、实际结果和证据：' +
        path,
    )
  if (fields.platform !== undefined && !m.platform)
    throw new Error('无效的执行平台：' + path)
  if (platform && m.platform !== platform)
    throw new Error('报告执行平台应为 ' + platform + '：' + path)
  if (!m.steps.length)
    throw new Error('验收报告必须包含实际执行或阻塞的步骤：' + path)
  for (const { screenshot } of m.steps) {
    if (screenshot && !existsSync(join(dirname(path), screenshot)))
      throw new Error('未找到步骤截图：' + screenshot)
  }
  const result = m.status
  if (result !== 'PASS' && result !== 'FAIL' && result !== 'BLOCKED')
    throw new Error('无效的报告状态：' + path)
  // 登记后标记独立明细，清理时可区分它和缺失汇总的批次。
  if (run.items.length === 1 && fields.singleCase === undefined)
    save(
      path,
      source.replace(/^(\uFEFF?---[ \t]*)(\r?\n)/, '$1$2singleCase: true$2'),
    )
  return result
}

type Progress = ReturnType<typeof progress>
type Batch = Progress & {
  baseURL: string
  pending: (Run['items'][number] & { report: string; reportExists: boolean })[]
}
export async function runCommand(
  root: string,
  args: string[],
  getTarget: (saved?: string) => Promise<Target>,
): Promise<Plan | Batch | Progress | Progress[]> {
  const [action, ...params] = args
  const dir = join(root, '.case-runs')
  if (action === 'plan' || action === 'start') {
    const target = await getTarget()
    const selection = { target, ...plan(root, params, target.environment) }
    if (action === 'plan') return selection
    const startedAt = new Date().toISOString()
    const id =
      startedAt.slice(0, 19).replaceAll(':', '').replace('T', '_') +
      '_' +
      randomUUID().slice(0, 8)
    const run: Run = { id, startedAt, ...selection }
    save(runFile(root, id), JSON.stringify(run, null, 2) + '\n')
    return show(run)
  }
  function load(id: string): Run {
    const run: Run = JSON.parse(readFileSync(runFile(root, id), 'utf8'))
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
    if (p.summary && (p.remaining || action === 'record'))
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
  const target = await getTarget(run.target.environment)
  if (
    target.environment !== run.target.environment ||
    target.site !== run.target.site ||
    target.baseURL !== run.target.baseURL
  )
    throw new Error('目标站点或环境地址已变更，不能混用本轮结果')
  if (action === 'record') {
    const next = run.items.find((i) => !i.result)
    if (!next || next.key !== key)
      throw new Error('只能登记当前待执行用例：' + (next?.key ?? '本轮已结束'))
    next.result = readResult(run, next, join(root, reportPath(run, key)))
    next.finishedAt = new Date().toISOString()
    save(runFile(root, id), JSON.stringify(run, null, 2) + '\n')
  }
  return show(run)
}

async function run() {
  try {
    const args = process.argv.slice(2)
    const { env } = minimist(args, { string: 'env' })
    if (env !== undefined) {
      if (typeof env !== 'string' || !env)
        throw new Error('请用 --env 指定一个环境')
      const index = args.findIndex(
        (arg) => arg === '--env' || arg.startsWith('--env='),
      )
      args.splice(index, args[index] === '--env' ? 2 : 1)
    }
    const result = await runCommand(process.cwd(), args, async (saved) => {
      if (saved && env !== undefined && env !== saved)
        throw new Error('不能切换已有任务的环境')
      // node-config reads the environment once, on first import.
      const environment = saved ?? env
      if (environment !== undefined) process.env.NODE_ENV = environment
      delete process.env.NODE_CONFIG_ENV
      const { resolveTarget } = await import('#@@/config/test-target.ts')
      return resolveTarget()
    })
    console.log(JSON.stringify(result, null, 2))
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await run()
