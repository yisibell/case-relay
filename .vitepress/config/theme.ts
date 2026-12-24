import type { DefaultTheme } from 'vitepress'
import { reportEnvironment } from '#@/shared/report-scope.ts'
import { search } from '#@/config/search.ts'

export type DocsTheme = DefaultTheme.Config & {
  reportEnvironment: string
}

export function createThemeConfig(editPattern: string): DocsTheme {
  return {
    reportEnvironment,
    logo: '/caserelay.svg',
    socialLinks: [
      { icon: 'github', link: 'https://github.com/yisibell/case-relay' },
    ],
    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Copyright © 2026 Yisibell Hong（伊斯贝尔）',
    },
    nav: [
      {
        text: '指南',
        activeMatch: '^/guide/',
        items: [
          { text: '项目介绍', link: '/guide/project-overview' },
          { text: '快速上手', link: '/guide/quick-start' },
          { text: '环境配置', link: '/guide/site-config' },
          { text: '实施方案', link: '/guide/test-plan' },
          { text: '用例格式', link: '/guide/test-case-format' },
          { text: '报告格式', link: '/guide/report-format' },
        ],
      },
      {
        text: 'Skills',
        activeMatch: '^/skills/',
        items: [
          { text: '编写用例', link: '/skills/write' },
          { text: '执行用例', link: '/skills/run' },
        ],
      },
      {
        text: '用例',
        activeMatch: '^/(cases|tags|categories|archive)/',
        items: [
          { text: '全部用例', link: '/cases/' },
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
          { text: '批次汇总', link: '/reports/batches/' },
          { text: '需求验收', link: '/reports/jira/' },
          { text: '稳定回归', link: '/reports/regression/' },
          { text: 'Playwright', link: '/reports/playwright/' },
        ],
      },
    ],
    search,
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
  }
}
