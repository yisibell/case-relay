import { readFile } from 'node:fs/promises'
import type { PlaywrightRun } from '../../shared/playwright-report.ts'

export declare const data: PlaywrightRun[]

export default {
  watch: ['../../../docs/public/playwright-reports/*/run.json'],
  async load(files: string[]): Promise<PlaywrightRun[]> {
    const runs = await Promise.all(
      files.map(
        async (file) =>
          JSON.parse(await readFile(file, 'utf8')) as PlaywrightRun,
      ),
    )
    return runs.sort((left, right) =>
      right.startedAt.localeCompare(left.startedAt),
    )
  },
}
