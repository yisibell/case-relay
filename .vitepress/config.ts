import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createMermaid } from 'mermaid'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { defineConfigWithTheme, type DefaultTheme } from 'vitepress'
import config from '../config/environment.ts'
import { readCaseFrontmatter } from './shared/case-frontmatter.ts'
import { getFileModifiedTime } from './shared/document-timestamps.ts'
import { elementPlusResolver } from './shared/element-plus-resolver.ts'
import { readReportExecutionTime } from './shared/report-execution-time.ts'
import {
  copyPublicAssets,
  allowReportRequest,
  reportEnvironment,
  reportRoute,
} from './shared/report-scope.ts'

const casesDirectory = new URL('../docs/cases/regression/', import.meta.url)
const sidebarLabels: Record<string, string> = JSON.parse(
  readFileSync(new URL('_sidebar.json', casesDirectory), 'utf8'),
)

function readGroup(
  directory: URL,
  route: string,
  newestFirst: boolean,
  folders: string[],
) {
  const path = folders[0] === 'regression' ? folders.slice(1) : folders
  const reportRoot =
    newestFirst &&
    folders.length === 1 &&
    (folders[0] === 'jira' || folders[0] === 'regression')
  const label =
    newestFirst && folders.length === 1 && folders[0] === 'batches'
      ? '批量验收汇总'
      : reportRoot
        ? folders[0] === 'jira'
          ? '需求验收'
          : '稳定回归'
        : sidebarLabels[path.join('/')]
  return {
    link: reportRoot ? `/reports/${folders[0]}/` : undefined,
    text:
      typeof label === 'string' && label.trim()
        ? label
        : folders[folders.length - 1],
    items: readPages(directory, route, newestFirst, folders),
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
    .map(({ name }) =>
      readGroup(
        new URL(`${name}/`, directory),
        `${route}${name}/`,
        newestFirst,
        [...parents, name],
      ),
    )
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

const caseSidebars: Record<string, DefaultTheme.SidebarItem[]> = {
  '/cases/regression/': [
    { text: '回归用例', link: '/cases/regression/' },
    ...readPages(casesDirectory, '/cases/regression/'),
  ],
}
const jiraDirectory = new URL('../jira/', casesDirectory)
const jiraIndex = { text: '需求用例', link: '/cases/jira/' }
caseSidebars['/cases/jira/'] = [jiraIndex]
for (const { name } of readdirSync(jiraDirectory, {
  withFileTypes: true,
}).filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))) {
  const route = `/cases/jira/${name}/`
  const items = readPages(new URL(name + '/', jiraDirectory), route)
  if (!items.length) continue
  const group = { text: name, items }
  caseSidebars['/cases/jira/'].push(group)
  caseSidebars[route] = [jiraIndex, group]
}
const reportsDirectory = new URL(`../docs${reportRoute}`, import.meta.url)
const reportDirectoryPath = fileURLToPath(reportsDirectory)
const reportSidebar = () => [
  { text: '报告目录', link: '/reports/' },
  ...(existsSync(reportsDirectory)
    ? readPages(reportsDirectory, reportRoute, true)
    : []),
]
const docs = config.get<{
  title: string
  description: string
  base: string
  editPattern: string
}>('docs')
const base = docs.base.trim().replace(/^\/+|\/+$/g, '')
const editPattern = docs.editPattern.trim()
const mermaid = createMermaid()
mermaid.initialize({
  theme: 'neutral',
  deterministic: true,
  output: { cssVariables: false },
})
await mermaid.preload({ types: ['flowchart'], themes: ['neutral'] })

type DocsTheme = DefaultTheme.Config & { reportEnvironment: string }

export default defineConfigWithTheme<DocsTheme>({
  lang: 'zh-CN',
  title: docs.title,
  description: docs.description,
  base: base ? `/${base}/` : '/',
  srcDir: 'docs',
  srcExclude: [
    `reports/!(${reportEnvironment}|jira|regression|batches|playwright|index.md)/**`,
    'public/**',
  ],
  async buildEnd({ srcDir, outDir }) {
    await copyPublicAssets(srcDir, outDir)
  },
  lastUpdated: true,
  markdown: {
    config(md) {
      // Only decorate the leading ID in case headings. Keep the original heading for anchors and search.
      md.core.ruler.push('case-key', ({ tokens, env }) => {
        const key = env.relativePath?.match(
          /^cases\/([\w/-]+\/(CASE-\d{4,}))\.md$/,
        )
        if (!key) return
        const heading = tokens.findIndex(
          (t) => t.type === 'heading_open' && t.tag === 'h1',
        )
        if (heading < 0) return
        const text = tokens[heading + 1]?.children?.find(
          (t) => t.type === 'text',
        )
        if (text?.content.startsWith(key[2] + ' '))
          text.meta = { ...text.meta, caseKey: key[1], caseId: key[2] }
      })
      const renderText = md.renderer.rules.text!
      md.renderer.rules.text = (tokens, index, options, env, renderer) => {
        const html = renderText(tokens, index, options, env, renderer)
        const meta = tokens[index].meta
        if (!meta?.caseKey) return html
        return html.replace(
          meta.caseId,
          `<CaseKeyCopy case-key="${meta.caseKey}">${meta.caseId}</CaseKeyCopy>`,
        )
      }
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
    build: { copyPublicDir: false },
    plugins: [
      {
        name: 'case-relay:report-sidebar',
        apply: 'serve',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            if (!allowReportRequest(req.url ?? '', base, reportEnvironment)) {
              res.statusCode = 404
              res.end()
              return
            }
            next()
          })
        },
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
    reportEnvironment,
    nav: [
      {
        text: '指南',
        activeMatch: '^/guide/',
        items: [
          { text: '项目介绍', link: '/guide/project-overview' },
          { text: '站点和环境', link: '/guide/site-config' },
          { text: '技术实施方案', link: '/guide/test-plan' },
          { text: '用例格式', link: '/guide/test-case-format' },
          { text: 'Skill 使用说明', link: '/guide/skills' },
        ],
      },
      {
        text: '用例',
        activeMatch: '^/(cases|tags|categories|archive)/',
        items: [
          { text: '需求验收', link: '/cases/jira/' },
          { text: '稳定回归', link: '/cases/regression/' },
          { text: '标签', link: '/tags/' },
          { text: '分类', link: '/categories/' },
          { text: '归档', link: '/archive/' },
        ],
      },
      {
        text: '报告',
        activeMatch: '^/reports/',
        items: [
          { text: '批量验收汇总', link: '/reports/batches/' },
          { text: '需求验收报告', link: '/reports/jira/' },
          { text: '稳定回归报告', link: '/reports/regression/' },
          { text: 'Playwright 报告', link: '/reports/playwright/' },
        ],
      },
    ],
    sidebar: {
      ...caseSidebars,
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

          const { jiraId, tags, category, summary } = readCaseFrontmatter(
            env.frontmatter ?? {},
            casePath[1]?.split('/'),
          )
          const terms = [
            ...new Set([
              env.relativePath.slice(6, -3),
              jiraId,
              ...tags,
              category,
              summary,
            ]),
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
