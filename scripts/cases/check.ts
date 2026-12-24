import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmdirSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, join, relative, sep } from 'node:path'
import minimist from 'minimist'
import { resolveTarget } from '#@@/config/test-target.ts'

import { markdown, readFrontmatter } from '#@@/scripts/frontmatter.ts'
import {
  readCaseFrontmatter,
  readPlatforms,
  type Platform,
} from '#@/shared/case-frontmatter.ts'

const root = process.cwd()
const casesDir = join(root, 'docs/cases')
const directoryFormat =
  /^(?:jira\/[A-Z][A-Z0-9_]*-\d+|regression(?:\/[a-z0-9]+(?:-[a-z0-9]+)*){2})$/

function checkCases(target?: string) {
  const errors: string[] = []
  let maxId = 0n

  const scanRoot = target ? join(casesDir, target) : casesDir
  const entries = !existsSync(scanRoot)
    ? []
    : readdirSync(scanRoot, {
        recursive: !target,
        withFileTypes: true,
      })
        .filter(
          (entry) =>
            entry.isFile() &&
            entry.name.endsWith('.md') &&
            entry.name !== 'index.md',
        )
        .map((entry) => join(entry.parentPath, entry.name))
        .filter((file) =>
          relative(casesDir, file)
            .split(sep)
            .every((part) => !part.startsWith('.')),
        )
        .sort()

  for (const file of entries) {
    const path = relative(root, file)
    const folder = relative(casesDir, dirname(file)).split(sep).join('/')
    if (!directoryFormat.test(folder))
      errors.push(path + '：用例目录格式错误。')
    const match = basename(file).match(/^CASE-(\d{4,})\.md$/)
    if (!match) {
      errors.push(`${path}：文件名应为 CASE-xxxx.md。`)
      continue
    }

    const number = BigInt(match[1])
    const id = `CASE-${number.toString().padStart(4, '0')}`
    if (number === 0n || match[0] !== `${id}.md`) {
      errors.push(`${path}：编号从 CASE-0001 起，按四位补零。`)
    }

    if (number > maxId) maxId = number

    try {
      readCaseFrontmatter(readFrontmatter(readFileSync(file, 'utf8')), [
        ...folder.split('/'),
        id,
      ])
    } catch (error) {
      errors.push(path + '：' + String(error))
    }
  }

  const nextId = `CASE-${(maxId + 1n).toString().padStart(4, '0')}`
  return { errors, nextId, count: entries.length }
}

function createCase(
  directory: string,
  title: string,
  restrictEnvironment: boolean,
  platforms: Platform[],
) {
  const environment = restrictEnvironment
    ? resolveTarget().environment
    : undefined
  const folder = join(casesDir, directory)
  mkdirSync(folder, { recursive: true })
  const lock = join(folder, '.case-id-lock')
  try {
    mkdirSync(lock)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
      throw new Error('当前目录的用例编号正在分配，请稍后重试。', {
        cause: error,
      })
    }
    throw error
  }

  try {
    const { errors, nextId } = checkCases(directory)
    if (errors.length) throw new Error(errors.join('\n'))

    const [stage, category] = directory.split('/')
    const createdAt = new Intl.DateTimeFormat('sv-SE', {
      dateStyle: 'short',
      timeZone: 'Asia/Shanghai',
    }).format(new Date())
    const file = join(folder, `${nextId}.md`)
    writeFileSync(
      file,
      markdown(
        {
          title,
          summary: '',
          platforms,
          category: stage === 'regression' ? category : 'tasks',
          tags: [],
          createdAt,
          ...(environment ? { environments: [environment] } : {}),
        },
        `## 测试目标

待填写：说明要验证的业务行为。

## 前置条件

待填写：说明起始页面、权限和数据状态。

## 测试数据

- 数据名称：待填写

## 操作步骤

1. 待填写：说明操作对象、输入值和动作。

## 预期结果

1. 待填写：写出对应步骤可核对的结果。

## 取证要点

待填写：标明取证步骤及需要保留的关键状态。

## 数据清理

待填写：说明如何清理本次测试数据或恢复初始状态。
`,
      ),
      { flag: 'wx' },
    )
    console.log(`已创建 ${relative(root, file)}`)
  } finally {
    rmdirSync(lock)
  }
}

function run() {
  const args = minimist(process.argv.slice(2), {
    boolean: 'new',
    string: ['_', 'env', 'platform'],
  })
  const [directory, title] = args._

  if (
    args.new &&
    (args._.length !== 2 ||
      typeof directory !== 'string' ||
      !directoryFormat.test(directory) ||
      typeof title !== 'string' ||
      !title.trim() ||
      /[\r\n]/.test(title))
  ) {
    throw new Error(
      '用法：pnpm cases:new <jira/Jira编号 或 regression/业务功能/子功能> "<用例标题>" [--platform pc|mb]',
    )
  }

  if (args.new && typeof directory === 'string' && typeof title === 'string') {
    const selected = args.platform ?? 'pc'
    createCase(
      directory,
      title.trim(),
      args.env !== undefined,
      readPlatforms(Array.isArray(selected) ? selected : [selected]),
    )
  } else {
    const { errors, count } = checkCases()
    if (errors.length) {
      console.error(errors.join('\n'))
      process.exitCode = 1
    } else {
      console.log(`已检查 ${count} 条用例，路径、编号和 Frontmatter 校验通过。`)
    }
  }
}

run()
