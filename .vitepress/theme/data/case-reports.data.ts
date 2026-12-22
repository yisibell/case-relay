import { createContentLoader } from 'vitepress'
import { readReportExecutionTime } from '../../shared/report-execution-time.ts'
import { reportEnvironment, reportRoute } from '../../shared/report-scope.ts'

interface CaseReport {
  url: string
  environment?: string
  executedAt: string
  status?: string
}

type ReportsByCase = Record<string, CaseReport[]>

export declare const data: ReportsByCase

export default createContentLoader(reportRoute.slice(1) + '**/*.md', {
  includeSrc: true,
  transform(reports): ReportsByCase {
    const byCase: ReportsByCase = {}

    for (const { src, url } of reports) {
      if (!src || url.endsWith('/')) continue

      const [header, ...sections] = src.split(/^##[ \t]+/m)
      const environment = header
        .match(/^- 环境[：:][ \t]*([^\r\n]+)/m)?.[1]
        .replaceAll('`', '')
        .trim()
      if (environment && environment !== reportEnvironment)
        throw new Error(`报告环境与所在目录不一致：${url}`)
      const slug = url.slice(url.lastIndexOf('/') + 1).replace(/\.html$/, '')
      const executedAt = readReportExecutionTime(header, slug) ?? slug

      for (const section of sections) {
        const caseId = section.match(/^(CASE-\d{4,})(?=\s|$)/)?.[1]
        if (!caseId) continue

        const status = section
          .match(/^- 状态[：:]\s*(.+)$/m)?.[1]
          .replaceAll('`', '')
        const caseKey =
          url.slice(reportRoute.length, url.lastIndexOf('/') + 1) + caseId
        const related = (byCase[caseKey] ??= [])
        if (!related.some((report) => report.url === url)) {
          related.push({ url, environment, executedAt, status })
        }
      }
    }

    for (const related of Object.values(byCase)) {
      related.sort((left, right) =>
        right.executedAt.localeCompare(left.executedAt),
      )
    }

    return byCase
  },
})
