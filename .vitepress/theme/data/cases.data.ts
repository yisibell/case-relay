import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createContentLoader, getGitTimestamp } from 'vitepress'
import {
  readCaseFrontmatter,
  type Platform,
} from '../../shared/case-frontmatter.ts'
import { getFileModifiedTime } from '../../shared/document-timestamps.ts'

interface TestCase {
  caseKey: string
  stage: 'jira' | 'regression'
  relatedCases: string[]
  id: string
  title: string
  url: string
  category: string
  tags: string[]
  platforms: Platform[]
  createdAt?: string
  lastUpdated?: number
  jiraId?: string
  jiraUrl?: string
  summary?: string
}

export declare const data: { cases: TestCase[] }

const docsDir = fileURLToPath(new URL('../../../docs/', import.meta.url))

async function readLastUpdated(url: string, setting: unknown) {
  if (setting === false) return
  if (setting instanceof Date) return setting.getTime()

  const path = resolve(docsDir, `.${url.replace(/\.html$/, '')}.md`)
  return (await getGitTimestamp(path)) || getFileModifiedTime(path)
}

function readDate(value: unknown): string | undefined {
  if (value instanceof Date && Number.isFinite(value.getTime())) {
    return value.toISOString().slice(0, 10)
  }
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return
  const date = new Date(value)
  if (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  )
    return value
}

function readJiraUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return
  const url = URL.parse(value.trim())
  if (url && (url.protocol === 'https:' || url.protocol === 'http:')) {
    return url.href
  }
}

export default createContentLoader('cases/**/CASE-*.md', {
  async transform(pages): Promise<typeof data> {
    const cases: TestCase[] = []
    for (const { url, frontmatter } of pages) {
      const match = url.match(/^\/cases\/(?:(.+)\/)?(CASE-\d{4,})(?:\.html)?$/)
      if (!match) continue
      const [, directory, id] = match
      const stage = directory.startsWith('jira/') ? 'jira' : 'regression'
      const metadata = readCaseFrontmatter(frontmatter, directory.split('/'))
      const relatedCases = Array.isArray(frontmatter.relatedCases)
        ? frontmatter.relatedCases.filter(
            (key: unknown) => typeof key === 'string',
          )
        : []
      cases.push({
        id,
        stage,
        caseKey: directory + '/' + id,
        relatedCases,
        url,
        ...metadata,
        createdAt: readDate(frontmatter.createdAt),
        lastUpdated: await readLastUpdated(url, frontmatter.lastUpdated),
        jiraUrl: metadata.jiraId ? readJiraUrl(frontmatter.jiraUrl) : undefined,
      })
    }
    cases.sort(
      (left, right) =>
        (right.createdAt ?? '').localeCompare(left.createdAt ?? '') ||
        right.id.localeCompare(left.id, 'en', { numeric: true }),
    )
    return { cases }
  },
})
