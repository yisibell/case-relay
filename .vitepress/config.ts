import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createMermaid } from 'mermaid'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { defineConfig, type DefaultTheme } from 'vitepress'
import { readCaseFrontmatter } from './shared/case-frontmatter.ts'
import { getFileModifiedTime } from './shared/document-timestamps.ts'
import { elementPlusResolver } from './shared/element-plus-resolver.ts'
import { readReportExecutionTime } from './shared/report-execution-time.ts'

const casesDirectory = new URL('../docs/cases/', import.meta.url)
const sidebarLabels = new Map<string, Record<string, unknown>>()
for (const project of readdirSync(casesDirectory, { withFileTypes: true })) {
  if (!project.isDirectory()) continue
  const labelsFile = new URL(`${project.name}/_sidebar.json`, casesDirectory)
  if (!existsSync(labelsFile)) continue

  try {
    const labels: unknown = JSON.parse(readFileSync(labelsFile, 'utf8'))
    if (!labels || typeof labels !== 'object' || Array.isArray(labels)) {
      throw new Error('目录映射必须是 JSON 对象')
    }
    sidebarLabels.set(project.name, labels as Record<string, unknown>)
  } catch (error) {
    throw new Error(`无法读取目录映射 ${fileURLToPath(labelsFile)}`, {
      cause: error,
    })
  }
}

function readPages(
  directory: URL,
  route: string,
  newestFirst = false,
  parents: string[] = [],
): DefaultTheme.SidebarItem[] {
  const entries = readdirSync(directory, { withFileTypes: true })
    .filter(({ name }) => !name.startsWith('.'))
    .sort((left, right) =>
      left.name.localeCompare(right.name, 'en', { numeric: true }),
    )
  const groups = entries
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => {
      const folders = [...parents, name]
      const [project, ...relative] = folders
      const label = sidebarLabels.get(project)?.[relative.join('/') || '.']
      return {
        text: typeof label === 'string' && label.trim() ? label : name,
        items: readPages(
          new URL(`${name}/`, directory),
          `${route}${name}/`,
          newestFirst,
          folders,
        ),
      }
    })
    .filter(({ items }) => items.length)
  const pages = entries
    .filter(
      (entry) =>
        entry.isFile() &&
        entry.name.endsWith('.md') &&
        entry.name !== 'index.md',
    )
    .map(({ name }) => {
      const slug = name.slice(0, -3)
      const content = readFileSync(new URL(name, directory), 'utf8')
      const title = content.match(/^#\s+(.+)$/m)?.[1] ?? slug
      const executedAt = newestFirst
        ? readReportExecutionTime(content.split(/^##[ \t]+/m, 1)[0], slug)
        : undefined
      return {
        text: executedAt ? `${title} · ${executedAt.slice(0, 19)}` : title,
        link: `${route}${slug}`,
        executedAt,
      }
    })
  if (newestFirst) {
    pages.sort(
      (left, right) =>
        (right.executedAt ?? '').localeCompare(left.executedAt ?? '') ||
        right.link.localeCompare(left.link, 'en', { numeric: true }),
    )
  }

  return [...groups, ...pages.map(({ text, link }) => ({ text, link }))]
}

const cases = readPages(casesDirectory, '/cases/')
const reportsDirectory = new URL('../docs/reports/', import.meta.url)
const reportDirectoryPath = fileURLToPath(reportsDirectory)
const reportSidebar = () => [
  { text: '报告目录', link: '/reports/' },
  ...readPages(reportsDirectory, '/reports/', true),
]
const editPattern = process.env.DOCS_EDIT_PATTERN?.trim()
const mermaid = createMermaid()
mermaid.initialize({
  theme: 'neutral',
  deterministic: true,
  output: { cssVariables: false },
})
await mermaid.preload({ types: ['flowchart'], themes: ['neutral'] })

export default defineConfig({
  lang: 'zh-CN',
  title: 'CaseRelay',
  description: '按业务查阅验收用例及报告。',
  base: `${(process.env.DOCS_BASE || '').replace(/\/+$/, '')}/`,
  srcDir: 'docs',
  lastUpdated: true,
  markdown: {
    config(md) {
      const renderFence = md.renderer.rules.fence!
      md.renderer.rules.fence = (tokens, index, options, env, renderer) => {
        const { info, content } = tokens[index]
        const [language, ...caption] = info.trim().split(/\s+/)
        if (language !== 'mermaid') {
          return renderFence(tokens, index, options, env, renderer)
        }

        const { svg, width, height } = mermaid.renderSync(content)
        const image = Buffer.from(svg).toString('base64')
        const alt = md.utils.escapeHtml(caption.join(' ') || 'Mermaid 流程图')
        return `<figure class="mermaid-diagram"><img src="data:image/svg+xml;base64,${image}" width="${width}" height="${height}" alt="${alt}"></figure>\n`
      }
    },
  },
  transformPageData(page, { siteConfig }) {
    if (page.lastUpdated || page.frontmatter.lastUpdated === false) return

    return {
      lastUpdated: getFileModifiedTime(
        resolve(siteConfig.srcDir, page.filePath),
      ),
    }
  },
  vite: {
    plugins: [
      {
        name: 'case-relay:report-sidebar',
        apply: 'serve',
        hotUpdate({ file, server }) {
          if (
            this.environment.name !== 'client' ||
            !file.endsWith('.md') ||
            relative(reportDirectoryPath, file).startsWith('..')
          ) {
            return
          }

          const theme = server.config.vitepress?.site.themeConfig
          if (!theme) return
          const next = reportSidebar()
          if (
            JSON.stringify(theme.sidebar['/reports/']) === JSON.stringify(next)
          )
            return

          theme.sidebar['/reports/'] = next
          const { moduleGraph, hot } = this.environment
          // The report index and sidebar both consume the same virtual site data.
          const siteData = moduleGraph.getModuleById('/@siteData')
          if (siteData) moduleGraph.invalidateModule(siteData)
          hot.send({ type: 'full-reload' })
        },
      },
      AutoImport({
        include: [
          /\.vue(?:\?|$)/,
          /\.md(?:\?|$)/,
          /[\\/]\.vitepress[\\/]theme[\\/]index\.ts(?:\?|$)/,
        ],
        vueTemplate: true,
        imports: [
          { vue: ['computed', 'h', 'onMounted', 'onUnmounted', 'ref'] },
          {
            from: 'vitepress',
            imports: ['useData', 'withBase', { name: 'Theme', type: true }],
          },
          { 'vitepress/theme': [['default', 'DefaultTheme']] },
          {
            'element-plus/es/components/config-provider/index.mjs': [
              'ElConfigProvider',
            ],
            'element-plus/es/hooks/use-id/index.mjs': ['ID_INJECTION_KEY'],
            'element-plus/es/hooks/use-z-index/index.mjs': [
              'ZINDEX_INJECTION_KEY',
            ],
          },
        ],
        dts: fileURLToPath(
          new URL('./types/auto-imports.d.ts', import.meta.url),
        ),
        dtsMode: 'overwrite',
      }),
      Components({
        include: [/\.vue(?:\?|$)/, /\.md(?:\?|$)/],
        dirs: [fileURLToPath(new URL('./theme/components', import.meta.url))],
        resolvers: [elementPlusResolver],
        dts: fileURLToPath(new URL('./types/components.d.ts', import.meta.url)),
      }),
    ],
    ssr: { noExternal: ['element-plus'] },
  },
  themeConfig: {
    nav: [
      {
        text: '指南',
        activeMatch: '^/guide/',
        items: [
          { text: '项目介绍', link: '/guide/project-overview' },
          { text: '技术实施方案', link: '/guide/test-plan' },
          { text: '用例格式', link: '/guide/test-case-format' },
          { text: 'Skill 使用说明', link: '/guide/skills' },
        ],
      },
      {
        text: '用例',
        items: [
          { text: '全部用例', link: '/cases/' },
          { text: '标签', link: '/tags/' },
          { text: '分类', link: '/categories/' },
          { text: '归档', link: '/archive/' },
        ],
      },
      {
        text: '报告',
        activeMatch: '^/reports/',
        items: [
          { text: 'Ego Lite 验收', link: '/reports/' },
          { text: 'Playwright 回归', link: '/reports/playwright/' },
        ],
      },
    ],
    sidebar: {
      '/cases/': [{ text: '用例目录', link: '/cases/' }, ...cases],
      '/reports/': reportSidebar(),
    },
    search: {
      provider: 'local',
      options: {
        async _render(src, env, md) {
          const html = await md.renderAsync(src, env)
          if (env.frontmatter?.search === false) return ''

          const casePath = env.relativePath?.match(
            /^cases\/(?:(.+)\/)?CASE-\d{4,}\.md$/,
          )
          if (!casePath) return html

          const { jiraId, tags, project, category, summary } =
            readCaseFrontmatter(env.frontmatter ?? {}, casePath[1]?.split('/'))
          const terms = [
            ...new Set([jiraId, ...tags, project, category, summary]),
          ]
            .filter(Boolean)
            .join(' ')

          // Add metadata to the first search section so results point to the case title.
          return html.replace(
            /<\/h[1-6]>/i,
            (heading) => `${heading}\n<p>${md.utils.escapeHtml(terms)}</p>\n`,
          )
        },
        translations: {
          button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
          modal: { noResultsText: '没有找到相关文档' },
        },
      },
    },
    outline: { label: '本页目录' },
    editLink: editPattern
      ? { pattern: editPattern, text: '编辑此页' }
      : undefined,
    lastUpdated: {
      text: '最后更新',
      formatOptions: {
        dateStyle: 'short',
        timeStyle: 'medium',
        timeZone: 'Asia/Shanghai',
        hour12: false,
        forceLocale: true,
      },
    },
    sidebarMenuLabel: '目录',
    returnToTopLabel: '返回顶部',
    docFooter: { prev: '上一篇', next: '下一篇' },
  },
})
