import type { DefaultTheme } from 'vitepress'
import { readCaseFrontmatter } from '#@/shared/case-frontmatter.ts'
import { detailType } from '#@/config/pages.ts'

export const search: DefaultTheme.Config['search'] = {
  provider: 'local',
  options: {
    async _render(src, env, md) {
      const html = await md.renderAsync(src, env)
      if (env.frontmatter?.search === false) return ''

      const path = env.relativePath ?? ''
      const type = detailType(path)
      if (!type) return html
      const isCase = type === 'case'
      const fields = env.frontmatter ?? {}
      const key = isCase ? path.slice(6, -3) : fields.caseKey
      const terms = [key, fields.environment, fields.status, fields.tool]
      if (isCase) {
        const { jiraId, tags, category, summary, platforms } =
          readCaseFrontmatter(fields, path.slice(6, -3).split('/'))
        terms.push(...platforms, jiraId, ...tags, category, summary)
      }
      const escape = md.utils.escapeHtml
      return (
        '<h1 id="overview">' +
        escape(String(fields.title)) +
        '<a class="header-anchor" href="#overview"></a></h1><p>' +
        escape(terms.filter(Boolean).join(' ')) +
        '</p>' +
        html
      )
    },
    translations: {
      button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
      modal: { noResultsText: '没有找到相关文档' },
    },
  },
}
