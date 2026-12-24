import { readFrontmatter } from '#@@/scripts/frontmatter.ts'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test, type TestContext } from 'node:test'

function fixture(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), 'case-relay-env-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const save = (name: string, data: object) =>
    writeFileSync(join(dir, name + '.json'), JSON.stringify(data))
  save('default', { site: 'example' })
  for (const name of ['development', 'ft', 'pre', 'production'])
    save(name, { baseURL: 'https://' + name + '.example.com/' })
  const cases = join(dir, 'docs/cases/regression/tasks/edit')
  mkdirSync(cases, { recursive: true })
  writeFileSync(
    join(cases, 'CASE-0001.md'),
    '---\ntitle: 编辑\ncategory: tasks\ntags: [TodoMVC]\n---\n',
  )
  function run(args: string[], nodeEnv = '') {
    return spawnSync(
      process.execPath,
      [
        '--import',
        import.meta.resolve('tsx'),
        join(process.cwd(), 'scripts', args[0]),
        ...args.slice(1),
      ],
      {
        cwd: dir,
        env: {
          ...process.env,
          TSX_TSCONFIG_PATH: join(process.cwd(), 'tsconfig.json'),
          NODE_CONFIG_DIR: dir,
          NODE_ENV: nodeEnv,
          NODE_CONFIG_ENV: 'production',
        },
        encoding: 'utf8',
      },
    )
  }
  return { run, save, cases }
}

test('新建用例入口保留标题和目录，并将指定环境写入 Markdown', (t) => {
  const { run, cases } = fixture(t)
  const result = run(
    ['cases/new.ts', 'regression/tasks/edit', '--env', 'ft', '编辑 Todo 标题'],
    'pre',
  )
  assert.equal(result.status, 0, result.stderr)
  const file = readFileSync(join(cases, 'CASE-0002.md'), 'utf8')
  assert.equal(readFrontmatter(file).title, '编辑 Todo 标题')
  assert.equal(readFrontmatter(file).summary, '')
  assert.deepEqual(readFrontmatter(file).platforms, ['pc'])
  assert.deepEqual(
    [...file.matchAll(/^## (.+)$/gm)].map((match) => match[1]),
    [
      '测试目标',
      '前置条件',
      '测试数据',
      '操作步骤',
      '预期结果',
      '取证要点',
      '数据清理',
    ],
  )
  assert.match(file, /## 操作步骤\n\n1\. /)
  assert.match(file, /## 预期结果\n\n1\. /)
  assert.deepEqual(readFrontmatter(file).environments, ['ft'])
})

test('新建用例支持 MB、双端，拒绝未知平台', (t) => {
  const { run, cases } = fixture(t)
  const args = ['cases/new.ts', 'regression/tasks/edit', '标题', '--platform']
  for (const [id, flags, expected] of [
    ['0002', ['mb'], ['mb']],
    ['0003', ['mb', '--platform', 'pc'], ['pc', 'mb']],
  ] as const) {
    const result = run([...args, ...flags], 'development')
    assert.equal(result.status, 0, result.stderr)
    assert.deepEqual(
      readFrontmatter(readFileSync(join(cases, 'CASE-' + id + '.md'), 'utf8'))
        .platforms,
      expected,
    )
  }
  assert.notEqual(run([...args, 'other'], 'development').status, 0)
})

test('新建用例默认适用全部环境，不继承 NODE_ENV 限制', (t) => {
  const { run, cases } = fixture(t)
  const result = run(['cases/new.ts', 'regression/tasks/edit', '编辑'], 'pre')
  assert.equal(result.status, 0, result.stderr)
  assert.ok(
    !(
      'environments' in
      readFrontmatter(readFileSync(join(cases, 'CASE-0002.md'), 'utf8'))
    ),
  )
})

test('子进程按 --env、NODE_ENV、development 的优先级加载并合并环境配置', (t) => {
  const { run, save } = fixture(t)
  const args = ['cases/run.ts', 'plan', 'all']
  assert.equal(
    JSON.parse(run(args).stdout).target.baseURL,
    'https://development.example.com/',
  )
  assert.equal(
    JSON.parse(run(args, 'ft').stdout).target.baseURL,
    'https://ft.example.com/',
  )
  save('local-pre', { site: 'preview' })
  const plan = run(
    [
      'cases/run.ts',
      'plan',
      '--tag',
      'TodoMVC',
      '--env=pre',
      '--stage',
      'regression',
    ],
    'ft',
  )
  assert.equal(plan.status, 0, plan.stderr)
  assert.deepEqual(JSON.parse(plan.stdout).target, {
    site: 'preview',
    environment: 'pre',
    baseURL: 'https://pre.example.com/',
  })
})

test('新增环境文件即可使用，重复标签及分隔符后的参数原样透传', (t) => {
  const { run, save, cases } = fixture(t)
  save('qa-blue', { baseURL: 'https://qa.example.com/' })
  const plan = run([
    'cases/run.ts',
    'plan',
    '--tag',
    'TodoMVC',
    '--env=qa-blue',
    '--tag',
    'other tag',
  ])
  assert.equal(plan.status, 0, plan.stderr)
  assert.equal(JSON.parse(plan.stdout).target.environment, 'qa-blue')
  const result = run([
    'cases/new.ts',
    '--env',
    'qa-blue',
    'regression/tasks/edit',
    '--',
    '--env=literal title',
  ])
  assert.equal(result.status, 0, result.stderr)
  const text = readFileSync(join(cases, 'CASE-0002.md'), 'utf8')
  assert.equal(readFrontmatter(text).title, '--env=literal title')
  assert.deepEqual(readFrontmatter(text).environments, ['qa-blue'])
})

test('Playwright 启动时输出一次站点、环境和入口', (t) => {
  const { run } = fixture(t)
  const result = run([
    'tests/e2e.ts',
    '--env',
    'ft',
    '--list',
    '--reporter=list',
    '--config',
    join(process.cwd(), 'playwright.config.ts'),
  ])
  assert.equal(result.status, 0, result.stderr)
  assert.equal(
    result.stderr.split('站点 example · 环境 ft · 入口 https://ft.example.com/')
      .length,
    2,
  )
})

test('拒绝未知环境、重复参数、空地址和含凭据的地址', (t) => {
  const { run, save } = fixture(t)
  for (const args of [
    ['--env', 'staging'],
    ['--env'],
    ['--env', 'ft', '--env', 'pre'],
  ]) {
    assert.equal(run(['cases/run.ts', 'plan', 'all', ...args]).status, 1)
  }
  for (const baseURL of ['', 'https://a:b@example.com/']) {
    save('production', { baseURL })
    const result = run(['cases/run.ts', 'plan', 'all', '--env', 'production'])
    assert.equal(result.status, 1)
    assert.match(result.stderr, /production.json/)
  }
})
test('跨终端续跑沿用已保存的环境，拒绝显式切换或地址漂移', (t) => {
  const { run, save } = fixture(t)
  const start = run(['cases/run.ts', 'start', 'all', '--env', 'ft'])
  assert.equal(start.status, 0, start.stderr)
  const { id } = JSON.parse(start.stdout)
  const resume = ['cases/run.ts', 'resume', id]
  const result = run(resume, 'pre')
  assert.equal(result.status, 0, result.stderr)
  assert.equal(JSON.parse(result.stdout).environment, 'ft')
  assert.match(run([...resume, '--env', 'pre']).stderr, /不能切换/)
  save('ft', { baseURL: 'https://changed.example.com/' })
  assert.match(run(resume).stderr, /已变更/)
})
