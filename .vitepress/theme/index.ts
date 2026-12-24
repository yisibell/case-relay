import CaseDetail from '#@/theme/components/CaseDetail.vue'
import ReportDetail from '#@/theme/components/ReportDetail.vue'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import 'element-plus/theme-chalk/dark/css-vars.css'
import '#@/theme/styles/mermaid.scss'
import '#@/theme/styles/home.scss'
import '#@/theme/styles/guide.scss'
import '#@/theme/styles/pagination.scss'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.provide(ID_INJECTION_KEY, { prefix: 1024, current: 0 })
    app.provide(ZINDEX_INJECTION_KEY, { current: 0 })
  },
  Layout: () => {
    const { frontmatter } = useData()
    const type = frontmatter.value.detailType
    const slots =
      type === 'case'
        ? {
            'doc-before': () => h(CaseDetail),
            'doc-after': () => h(CaseDetail, { footer: true }),
          }
        : type === 'report'
          ? { 'doc-before': () => h(ReportDetail) }
          : {}
    return h(ElConfigProvider, { locale: zhCn }, () =>
      h(DefaultTheme.Layout, null, slots),
    )
  },
} satisfies Theme
