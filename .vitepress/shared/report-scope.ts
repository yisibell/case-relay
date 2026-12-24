import { readFrontmatter } from '#@@/scripts/frontmatter.ts'
import { readReport } from '#@/shared/report-detail.ts'
import { cp, readFile, realpath } from 'node:fs/promises'
import { join, posix, relative, sep } from 'node:path'
import config from '#@@/config/environment.ts'
import { validateEnvironment } from '#@@/config/test-target.ts'

export const reportEnvironment: string = config.util.getEnv('NODE_CONFIG_ENV')
validateEnvironment(reportEnvironment)
export const reportRoute = `/reports/env/${reportEnvironment}/`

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
    (scope === 'env' && rest[0] === environment)
  )
    return true
  return (
    /^(jira|regression|batches|playwright)$/.test(scope) &&
    /^(index\.(md|html))?$/.test(rest.join('/'))
  )
}

// Vite 默认复制整个 public 目录。仅发布共享资源和本环境的原始报告。
export async function copyPublicAssets(
  srcDir: string,
  outDir: string,
  pages: string[] = [],
) {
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

  // Frontmatter 的截图不会进入 Markdown 资源管线，只发布当前环境实际引用的图片。
  const prefix = reportRoute.slice(1)
  for (const page of pages) {
    if (
      !page.startsWith(prefix) ||
      !page.endsWith('.md') ||
      page.startsWith(prefix + 'batches/')
    )
      continue
    const fields = readFrontmatter(await readFile(join(srcDir, page), 'utf8'))
    if (!fields.steps) continue
    const { steps } = readReport(fields, page.slice(prefix.length))
    const images = new Set(steps.map((step) => step.screenshot))
    for (const image of images) {
      if (!image) continue
      const file = posix.join(posix.dirname(page), image)
      const source = join(srcDir, file)
      if ((await realpath(source)) !== join(await realpath(srcDir), file))
        throw new Error('不可发布链接截图：' + file)
      await cp(source, join(outDir, file))
    }
  }
}
