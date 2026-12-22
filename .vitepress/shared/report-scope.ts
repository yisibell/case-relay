import { cp } from 'node:fs/promises'
import { join, posix, relative, sep } from 'node:path'
import config from '../../config/environment.ts'
import { validateEnvironment } from '../../config/test-target.ts'

export const reportEnvironment: string = config.util.getEnv('NODE_CONFIG_ENV')
validateEnvironment(reportEnvironment)
export const reportRoute = `/reports/${reportEnvironment}/`

const archives = new Set(['playwright-reports', 'midscene-reports'])

export function isPublicAsset(path: string, environment: string) {
  const [folder, scope] = path.split('/')
  return !archives.has(folder.toLowerCase()) || !scope || scope === environment
}

// 开发服务器可通过 public 路径和 Vite 的文件系统路径访问同一份文件。
export function allowReportRequest(
  url: string,
  base: string,
  environment: string,
) {
  let path: string
  try {
    path = posix
      .normalize(
        '/' + decodeURIComponent(url.split('?')[0]).replaceAll('\\', '/'),
      )
      .slice(1)
  } catch {
    return false
  }
  if (base && path.startsWith(base + '/')) path = path.slice(base.length + 1)
  path = path.replace(/^@fs\/.*?\/docs\//i, '').replace(/^public\//i, '')
  const [folder, scope, ...rest] = path.split('/')
  if (folder.toLowerCase() !== 'reports')
    return isPublicAsset(path, environment)
  if (
    !scope ||
    scope === 'index.html' ||
    scope === 'index.md' ||
    scope === environment
  )
    return true
  return (
    /^(jira|regression|batches|playwright)$/.test(scope) &&
    /^(index\.(md|html))?$/.test(rest.join('/'))
  )
}

// Vite 默认复制整个 public 目录。仅发布共享资源和本环境的原始报告。
export async function copyPublicAssets(srcDir: string, outDir: string) {
  const root = join(srcDir, 'public')
  await cp(root, outDir, {
    recursive: true,
    filter(source) {
      return isPublicAsset(
        relative(root, source).split(sep).join('/'),
        reportEnvironment,
      )
    },
  })
}
