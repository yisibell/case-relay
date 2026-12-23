import { createContentLoader } from 'vitepress'
import { readReport } from '../../shared/report-detail.ts'
import { reportEnvironment, reportRoute } from '../../shared/report-scope.ts'

type Entry = Pick<
  ReturnType<typeof readReport>,
  | 'title'
  | 'caseKey'
  | 'environment'
  | 'executedAt'
  | 'status'
  | 'tool'
  | 'stage'
> & { url: string }
export declare const data: Entry[]
export default createContentLoader(reportRoute.slice(1) + '**/*.md', {
  transform(pages): Entry[] {
    return (
      pages
        // 保留旧单条汇总的直达链接，但不计入批量验收列表。
        .filter(
          ({ url, frontmatter }) =>
            !url.startsWith(reportRoute + 'batches/') ||
            frontmatter.total !== 1,
        )
        .map(({ url, frontmatter }) => {
          const path = url
            .slice(reportRoute.length)
            .replace(/(?:\.html)?$/, '.md')
          const {
            title,
            caseKey,
            environment,
            executedAt,
            status,
            tool,
            stage,
          } = readReport(frontmatter, path)
          if (environment !== reportEnvironment)
            throw new Error('报告环境与所在目录不一致：' + url)
          return {
            title,
            caseKey,
            environment,
            executedAt,
            status,
            tool,
            stage,
            url,
          }
        })
        .sort(
          (a, b) =>
            Date.parse(b.executedAt) - Date.parse(a.executedAt) ||
            b.url.localeCompare(a.url),
        )
    )
  },
})
