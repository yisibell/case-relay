import { resolve } from 'node:path'
import type { UserConfig } from 'vitepress'
import { getFileModifiedTime } from '#@/shared/document-timestamps.ts'
import { reportRoute } from '#@/shared/report-scope.ts'

export function detailType(path: string) {
  if (/^cases\/(jira|regression)\/.+\/CASE-\d+\.md$/.test(path)) return 'case'
  if (path.startsWith(reportRoute.slice(1))) return 'report'
}

export const transformPageData: UserConfig['transformPageData'] = (
  page,
  { siteConfig },
) => {
  if (/^(guide|skills)\//.test(page.relativePath)) {
    page.frontmatter.pageClass = [page.frontmatter.pageClass, 'guide-page']
      .filter(Boolean)
      .join(' ')
  }
  const type = detailType(page.relativePath)
  if (type) {
    Object.assign(page.frontmatter, {
      detailType: type,
      sidebar: false,
      aside: false,
      outline: false,
      prev: false,
      next: false,
      lastUpdated: false,
    })
    delete page.lastUpdated
    if (type === 'report') page.frontmatter.editLink = false
    else
      page.title =
        page.relativePath.split('/').at(-1)!.slice(0, -3) +
        ' ' +
        page.frontmatter.title
    return
  }
  if (page.lastUpdated || page.frontmatter.lastUpdated === false) return

  return {
    lastUpdated: getFileModifiedTime(resolve(siteConfig.srcDir, page.filePath)),
  }
}
