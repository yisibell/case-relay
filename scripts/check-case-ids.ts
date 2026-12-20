import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmdirSync,
  writeFileSync,
} from 'node:fs'
import { basename, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import minimist from 'minimist'

const root = fileURLToPath(new URL('../', import.meta.url))
const casesDir = join(root, 'docs/cases')
const args = minimist(process.argv.slice(2), { boolean: 'new', string: '_' })
const [directory, title] = args._
const directoryFormat =
  /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*){2}$/

if (
  args.new &&
  (args._.length !== 2 ||
    typeof directory !== 'string' ||
    !directoryFormat.test(directory) ||
    typeof title !== 'string' ||
    !title.trim() ||
    /[\r\n]/.test(title))
) {
  throw new Error('用法：pnpm cases:new <项目/业务功能/子功能> "<用例标题>"')
}

function checkCases() {
  const byId = new Map<string, string[]>()
  const errors: string[] = []
  let maxId = 0n

  const entries = readdirSync(casesDir, {
    recursive: true,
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

    const files = byId.get(id) ?? []
    files.push(path)
    byId.set(id, files)
    if (number > maxId) maxId = number

    const source = readFileSync(file, 'utf8')
    const body = source.startsWith('---')
      ? source.replace(/^---[ \t]*\r?\n[\s\S]*?^---[ \t]*(?:\r?\n|$)/m, '')
      : source
    const heading = body.match(/^# +([^\s]+) +\S/m)?.[1]
    if (heading !== id) {
      errors.push(`${path}：一级标题应以 ${id} 和空格开头。`)
    }
  }

  for (const [id, files] of byId) {
    if (files.length > 1) {
      errors.push(
        `${id} 编号重复：\n${files.map((file) => `  - ${file}`).join('\n')}`,
      )
    }
  }

  const nextId = `CASE-${(maxId + 1n).toString().padStart(4, '0')}`
  return { errors, nextId, count: entries.length }
}

function createCase(directory: string, title: string) {
  const lock = join(casesDir, '.case-id-lock')
  try {
    mkdirSync(lock)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
      throw new Error('当前工作区的用例编号正在分配，请稍后重试。', {
        cause: error,
      })
    }
    throw error
  }

  try {
    const { errors, nextId } = checkCases()
    if (errors.length) throw new Error(errors.join('\n'))

    const [project, category] = directory.split('/')
    const createdAt = new Intl.DateTimeFormat('sv-SE', {
      dateStyle: 'short',
      timeZone: 'Asia/Shanghai',
    }).format(new Date())
    const folder = join(casesDir, directory)
    mkdirSync(folder, { recursive: true })
    const file = join(folder, `${nextId}.md`)
    writeFileSync(
      file,
      `---
project: ${project}
category: ${category}
createdAt: '${createdAt}'
---

# ${nextId} ${title}

- 适用环境：待确认
- 前置条件：待填写
- 测试数据：待填写
- 操作步骤：
  1. 待填写
- 预期结果：
  1. 待填写

## 待确认事项

- 补全执行条件、步骤和预期结果。
`,
      { flag: 'wx' },
    )
    console.log(`已创建 ${relative(root, file)}`)
  } finally {
    rmdirSync(lock)
  }
}

if (args.new && typeof directory === 'string' && typeof title === 'string') {
  createCase(directory, title.trim())
} else {
  const { errors, nextId, count } = checkCases()
  if (errors.length) {
    console.error(errors.join('\n'))
    process.exitCode = 1
  } else {
    console.log(
      `已检查 ${count} 条用例，编号唯一。当前下一个编号是 ${nextId}。`,
    )
  }
}
