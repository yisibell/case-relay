import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { readFrontmatter } from '#@@/scripts/frontmatter.ts'
import { readCaseFrontmatter, isPlatform } from '#@/shared/case-frontmatter.ts'

export const casePattern =
  /^(?:jira\/[A-Z][A-Z0-9_]*-\d+|regression(?:\/[a-z0-9]+(?:-[a-z0-9]+)*){2})\/CASE-\d{4,}$/

function catalog(root: string) {
  const dir = join(root, 'docs/cases')
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => /\/CASE-\d+\.md$/.test(file))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .map((file) => {
      const key = file.slice(0, -3)
      if (!casePattern.test(key)) throw new Error('用例路径无效：' + file)
      const fields = readFrontmatter(readFileSync(join(dir, file), 'utf8'))
      return { key, ...readCaseFrontmatter(fields, key.split('/')) }
    })
}

export function plan(root: string, args: string[], environment: string) {
  const multi = { type: 'string', multiple: true } as const
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      stage: { type: 'string' },
      platform: multi,
      tag: multi,
      category: multi,
      'batch-size': { type: 'string' },
    },
  })
  const batchSize = Number(values['batch-size'] ?? 5)
  if (!Number.isSafeInteger(batchSize) || batchSize < 1)
    throw new Error('--batch-size 必须为正整数')
  const platform = values.platform?.[0]
  if (
    (platform !== undefined && !isPlatform(platform)) ||
    (values.platform?.length ?? 0) > 1
  )
    throw new Error('--platform 请指定一个平台 pc 或 mb')
  let stage = values.stage
  const scopes = positionals.map((s) =>
    s
      .replaceAll('\\', '/')
      .replace(/^\.?\/?docs\/cases\//, '')
      .replace(/\.md$|\/$/, ''),
  )
  if (scopes[0] === 'jira' || scopes[0] === 'regression') {
    if (stage && stage !== scopes[0]) throw new Error('测试阶段冲突')
    stage = scopes.shift()
  }
  if (stage !== undefined && stage !== 'jira' && stage !== 'regression')
    throw new Error('--stage 仅支持 jira 或 regression')
  const explicitAll = scopes[0] === 'all'
  if (explicitAll) scopes.shift()
  const tags = values.tag ?? [],
    categories = values.category ?? []
  if (
    !explicitAll &&
    !platform &&
    !stage &&
    !scopes.length &&
    !tags.length &&
    !categories.length
  )
    throw new Error('请指定用例、筛选条件或 all')
  const candidates = catalog(root).filter(
    (item) =>
      (!platform || item.platforms.includes(platform)) &&
      (!stage || item.key.startsWith(stage + '/')) &&
      (!tags.length || tags.some((tag) => item.tags.includes(tag))) &&
      (!categories.length || categories.includes(item.category)),
  )
  const keys = new Set<string>()
  for (const scope of scopes) {
    const short = /^CASE-\d+$/.test(scope)
    const matches = candidates.filter(({ key }) =>
      short
        ? key.endsWith('/' + scope)
        : key === scope ||
          key.startsWith(scope + '/') ||
          key.startsWith('jira/' + scope + '/'),
    )
    if (!matches.length) throw new Error('筛选范围内找不到用例：' + scope)
    if (short && matches.length > 1)
      throw new Error(
        '编号不唯一，请指定完整路径：\n' + matches.map((m) => m.key).join('\n'),
      )
    for (const item of matches) keys.add(item.key)
  }
  const selected = candidates.filter(
    (item) => !scopes.length || keys.has(item.key),
  )
  if (!selected.length) throw new Error('没有匹配的用例')
  const skipped: string[] = []
  const items = selected
    .filter(({ key, environments }) => {
      if (!environments.length || environments.includes(environment))
        return true
      skipped.push(key)
      return false
    })
    .map(({ key, title, platforms }, i) => ({
      platform: platform ?? platforms[0],
      key,
      title,
      batch: Math.floor(i / batchSize) + 1,
    }))
  if (!items.length)
    throw new Error(
      '以下用例不适用于环境 ' + environment + '：' + skipped.join('、'),
    )
  return { batchSize, items, skipped, platform }
}
