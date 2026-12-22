import { readFile } from 'node:fs/promises'
import type { PlaywrightRun } from '../../shared/playwright-report.ts'
import { reportEnvironment } from '../../shared/report-scope.ts'

export declare const data: PlaywrightRun[]

export default {
  watch: [
    `../../../docs/public/playwright-reports/${reportEnvironment}/*/run.json`,
  ],
  async load(files: string[]): Promise<PlaywrightRun[]> {
    const runs = await Promise.all(
      files.map(
        async (file) =>
          JSON.parse(await readFile(file, 'utf8')) as PlaywrightRun,
      ),
    )
    if (runs.some((run) => run.environment !== reportEnvironment))
      throw new Error('Playwright 报告环境与所在目录不一致。')
    return runs.sort((left, right) =>
      right.startedAt.localeCompare(left.startedAt),
    )
  },
}
