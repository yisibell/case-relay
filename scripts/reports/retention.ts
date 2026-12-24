import { readFrontmatter } from '#@@/scripts/frontmatter.ts'
import {
  existsSync,
  lstatSync,
  readdirSync,
  readFileSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { join, posix } from 'node:path'
import { casePattern } from '#@@/scripts/cases/plan.ts'
import { validName } from '#@@/config/test-target.ts'

interface Policy {
  maxReports: number
}

// 只枚举普通文件，拒绝沿目录链接进入仓库外部。
function files(
  root: string,
  directory: string,
  markdownOnly = false,
): string[] {
  const dir = join(root, directory)
  if (!existsSync(dir)) return []
  if (lstatSync(dir).isSymbolicLink()) throw new Error('不清理链接目录：' + dir)
  const result: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = directory + '/' + entry.name
    if (entry.isSymbolicLink()) throw new Error('不清理符号链接：' + file)
    if (entry.isDirectory()) {
      if (markdownOnly && file === 'docs/public') continue
      result.push(...files(root, file, markdownOnly))
    } else if (entry.isFile() && (!markdownOnly || file.endsWith('.md')))
      result.push(file)
  }
  return result
}

function links(file: string, text: string) {
  const paths = new Set<string>()
  const matches = text.matchAll(
    /(?:\]\(\s*|withBase\(\s*['"]|(?:href|src)=["'](?!withBase\())([^'")\s?#]+)/g,
  )
  for (const [, raw] of matches) add(raw)
  if (file.startsWith('docs/reports/env/')) {
    try {
      const fields = readFrontmatter(text)
      for (const url of [fields.reportUrl, fields.replayUrl]) {
        if (typeof url === 'string') add(url.split(/[?#]/)[0])
      }
      return { paths, fields }
    } catch {
      return { paths }
    }
  }
  return { paths }

  function add(raw: string) {
    if (/^(?:\w+:|\/\/)/.test(raw)) return
    const url = decodeURIComponent(raw).replaceAll('\\', '/')
    const target = posix.normalize(
      url.startsWith('/') ? 'docs' + url : posix.join(posix.dirname(file), url),
    )
    paths.add(target.replace(/\.html$/, '.md'))
    paths.add(
      target.replace(
        /^docs\/(playwright-reports|midscene-reports)\//,
        'docs/public/$1/',
      ),
    )
  }
}

function detailLink(summary: string, file: string) {
  return '[查看报告](' + posix.relative(posix.dirname(summary), file) + ')'
}

function buildPlan(root: string, environment: string, policy: Policy) {
  if (
    !validName(environment) ||
    !Number.isSafeInteger(policy?.maxReports) ||
    policy.maxReports < 1
  )
    throw new Error('环境名必须有效，maxReports 必须为正整数')
  const base = 'docs/reports/env/' + environment + '/'
  const pw = 'docs/public/playwright-reports/' + environment + '/'
  const mid = 'docs/public/midscene-reports/' + environment + '/'
  const refs = new Map<string, Set<string>>()
  const candidates = new Set<string>()
  const history = new Map<string, { file: string; time: number }[]>()
  const completed = new Map<string, string>()
  const batches = new Map<string, string[]>()
  for (const file of files(root, 'docs', true)) {
    const text = readFileSync(join(root, file), 'utf8')
    const { paths, fields: m } = links(file, text)
    refs.set(file, paths)
    if (!file.startsWith(base)) continue
    const path = file.slice(base.length)
    const match = path.match(
      /^(.+)_(\d{4}-\d\d-\d\d_\d{6}(?:_\d{3}|_[a-f0-9]{8})?)\.md$/,
    )
    // 即使明细还没写完或格式异常，也要保护对应的汇总和其他明细。
    if (
      match &&
      casePattern.test(match[1]) &&
      /_[a-f0-9]{8}$/.test(match[2]) &&
      m?.singleCase !== true
    ) {
      const summary = base + 'batches/' + match[2] + '.md'
      const group = batches.get(summary) ?? []
      group.push(file)
      batches.set(summary, group)
    }
    if (
      !m ||
      m.environment !== environment ||
      typeof m.executedAt !== 'string' ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(m.executedAt)
    )
      continue
    const time = Date.parse(m.executedAt)
    if (!Number.isFinite(time)) continue
    if (/^batches\/\d{4}-\d\d-\d\d_\d{6}_[a-f0-9]{8}\.md$/.test(path)) {
      if (
        m.batchId === posix.basename(file, '.md') &&
        typeof m.total === 'number' &&
        m.total > 0 &&
        m.completed === m.total
      )
        completed.set(file, text)
      continue
    }
    if (
      !match ||
      !casePattern.test(match[1]) ||
      m.caseKey !== match[1] ||
      !['PASS', 'FAIL', 'BLOCKED', 'FLAKY'].includes(String(m.status))
    )
      continue
    if (/_[a-f0-9]{8}$/.test(match[2]) && m.batchId !== match[2]) continue
    const list = history.get(match[1]) ?? []
    list.push({ file, time })
    history.set(match[1], list)
  }
  const historyFiles = new Set<string>()
  for (const list of history.values()) {
    for (const { file } of list) historyFiles.add(file)
    list.sort((a, b) => b.time - a.time || b.file.localeCompare(a.file))
    for (const { file } of list.slice(policy.maxReports)) candidates.add(file)
  }
  // 未完成或异常批次整组保护。已完成批次允许逐条淘汰，保留原始统计。
  for (const [summary, group] of batches) {
    const text = completed.get(summary)
    if (!text || group.some((file) => !historyFiles.has(file))) {
      for (const file of group) candidates.delete(file)
      continue
    }
    const targets = refs.get(summary)!
    candidates.add(summary)
    for (const file of group) {
      refs.get(file)!.add(summary)
      if (text.includes(detailLink(summary, file))) targets.delete(file)
      else targets.add(file)
    }
  }
  // 从所有留存文档沿链接遍历，保护被间接引用的明细和附件。
  const kept = new Set([...refs.keys()].filter((file) => !candidates.has(file)))
  for (const file of kept) {
    for (const target of refs.get(file) ?? []) {
      candidates.delete(target)
      kept.add(target)
    }
  }

  const assets = new Set<string>()
  for (const file of candidates) {
    if (!file.startsWith(base + 'batches/'))
      assets.add(
        posix.join(posix.dirname(file), 'assets', posix.basename(file, '.md')),
      )
    for (const target of refs.get(file) ?? []) {
      if (
        target.startsWith(mid) &&
        /^[\w-]+\.html$/.test(target.slice(mid.length))
      )
        assets.add(target)
      if (target.startsWith(pw)) {
        const id = target.slice(pw.length).split('/')[0]
        if (validName(id)) assets.add(pw + id)
      }
    }
  }
  // 用目录前缀保护整份 Playwright 运行和同组截图。
  const protectedPaths = new Set<string>()
  for (const target of kept) {
    for (
      let path = target;
      path.startsWith('docs/');
      path = posix.dirname(path)
    )
      protectedPaths.add(path)
  }
  const result = [...candidates]
  for (const asset of assets) {
    if (protectedPaths.has(asset)) continue
    let current = root
    for (const part of asset.split('/')) {
      current = join(current, part)
      if (existsSync(current) && lstatSync(current).isSymbolicLink())
        throw new Error('不清理符号链接：' + asset)
    }
    if (!existsSync(current)) continue
    if (asset.startsWith(mid)) {
      if (lstatSync(current).isFile()) result.push(asset)
      continue
    }
    if (asset.startsWith(pw)) {
      const manifest = join(current, 'run.json')
      if (!existsSync(manifest) || !lstatSync(manifest).isFile()) continue
      const run = JSON.parse(readFileSync(manifest, 'utf8'))
      if (run.id !== posix.basename(asset) || run.environment !== environment)
        continue
    }
    result.push(...files(root, asset))
  }
  const updates = new Map<string, string>()
  for (const [summary, group] of batches) {
    const original = completed.get(summary)
    if (!original || candidates.has(summary)) continue
    let text = original
    for (const file of group) {
      if (candidates.has(file))
        text = text.replaceAll(detailLink(summary, file), '已清理')
    }
    if (text !== original) updates.set(summary, text)
  }
  return { removals: result.sort(), updates }
}

export function planCleanup(root: string, environment: string, policy: Policy) {
  return buildPlan(root, environment, policy).removals
}

export function cleanReports(
  root: string,
  environment: string,
  policy: Policy,
  dryRun: boolean,
) {
  const { removals, updates } = buildPlan(root, environment, policy)
  console.log(
    `[${environment}] ${dryRun ? '预览' : '清理'} ${removals.length} 个文件，更新 ${updates.size} 份汇总，每条用例保留最近 ${policy.maxReports} 份`,
  )
  for (const [file, text] of updates) {
    console.log('更新汇总：' + file)
    if (!dryRun) writeFileSync(join(root, file), text)
  }
  for (const file of removals) {
    console.log(file)
    if (dryRun) continue
    unlinkSync(join(root, file))
    for (
      let dir = posix.dirname(file);
      dir.split('/').length >= 4;
      dir = posix.dirname(dir)
    ) {
      if (readdirSync(join(root, dir)).length) break
      rmdirSync(join(root, dir))
    }
  }
}
