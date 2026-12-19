import { statSync } from 'node:fs'

export function getFileModifiedTime(path: string): number | undefined {
  return statSync(path, { throwIfNoEntry: false })?.mtimeMs
}
