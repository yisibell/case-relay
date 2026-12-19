import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { defineConfig, type DefaultTheme } from 'vitepress'
import { categoryLabel, featureLabel } from './config/labels/index.ts'
import { readCaseFrontmatter } from './shared/case-frontmatter.ts'
import { getFileModifiedTime } from './shared/document-timestamps.ts'
import { elementPlusResolver } from './shared/element-plus-resolver.ts'
import { readReportExecutionTime } from './shared/report-execution-time.ts'

function readPages(
  directory: URL,
  route: string,
  newestFirst = false,
  category?: string,
): DefaultTheme.SidebarItem[] {
  const entries = readdirSync(directory, { withFileTypes: true })
    .filter(({ name }) => !name.startsWith('.'))
    .sort((left, right) =>
      left.name.localeCompare(right.name, 'en', { numeric: true }),
    )
  const groups = entries
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => ({
      text: category ? featureLabel(category, name) : categoryLabel(name),
      items: readPages(
        new URL(`${name}/`, directory),
        `${route}${name}/`,
        newestFirst,
        category ?? name,
      ),
    }))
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

const cases = readPages(new URL('../docs/cases/', import.meta.url), '/cases/')
const reports = readPages(
  new URL('../docs/reports/', import.meta.url),
  '/reports/',
  true,
)
const editPattern = process.env.DOCS_EDIT_PATTERN?.trim()

export default defineConfig({
  lang: 'zh-CN',
  title: 'CaseRelay',
  description: '按业务查阅验收用例及报告。',
  base: `${(process.env.DOCS_BASE || '').replace(/\/+$/, '')}/`,
  srcDir: 'docs',
  lastUpdated: true,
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
      { text: '测试方案', link: '/guide/test-plan' },
      {
        text: '用例',
        items: [
          { text: '全部用例', link: '/cases/' },
          { text: '标签', link: '/tags/' },
          { text: '分类', link: '/categories/' },
          { text: '归档', link: '/archive/' },
        ],
      },
      { text: '报告', link: '/reports/' },
      { text: '用例格式', link: '/guide/test-case-format' },
    ],
    sidebar: {
      '/cases/': [{ text: '用例目录', link: '/cases/' }, ...cases],
      '/reports/': [{ text: '报告目录', link: '/reports/' }, ...reports],
    },
    search: {
      provider: 'local',
      options: {
        async _render(src, env, md) {
          const html = await md.renderAsync(src, env)
          if (env.frontmatter?.search === false) return ''

          const casePath = env.relativePath?.match(
            /^cases\/(?:([^/]+)\/)?(?:[^/]+\/)*CASE-\d{4,}\.md$/,
          )
          if (!casePath) return html

          const { jiraId, tags, category, summary } = readCaseFrontmatter(
            env.frontmatter ?? {},
            casePath[1],
          )
          const terms = [
            ...new Set([
              jiraId,
              ...tags,
              category,
              categoryLabel(category),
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
