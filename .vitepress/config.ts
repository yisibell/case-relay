import { defineConfig } from 'vitepress'
import config from '#@@/config/environment.ts'
import { markdown } from '#@/config/markdown.ts'
import { transformPageData } from '#@/config/pages.ts'
import { createThemeConfig, type DocsTheme } from '#@/config/theme.ts'
import { createViteConfig } from '#@/config/vite.ts'
import { copyPublicAssets, reportEnvironment } from '#@/shared/report-scope.ts'

const docs = config.get<{
  title: string
  description: string
  base: string
  editPattern: string
}>('docs')
const base = docs.base.trim().replace(/^\/+|\/+$/g, '')
const basePath = base ? `/${base}/` : '/'

export default defineConfig<DocsTheme>({
  lang: 'zh-CN',
  title: docs.title,
  description: docs.description,
  base: basePath,
  head: [
    [
      'link',
      { rel: 'icon', type: 'image/svg+xml', href: basePath + 'caserelay.svg' },
    ],
  ],
  srcDir: 'docs',
  srcExclude: [`reports/env/!(${reportEnvironment})/**`, 'public/**'],
  async buildEnd({ srcDir, outDir, pages }) {
    await copyPublicAssets(srcDir, outDir, pages)
  },
  lastUpdated: true,
  markdown,
  transformPageData,
  vite: createViteConfig(base),
  themeConfig: createThemeConfig(docs.editPattern.trim()),
})
