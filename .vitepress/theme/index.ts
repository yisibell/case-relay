import zhCn from 'element-plus/es/locale/lang/zh-cn'
import 'element-plus/theme-chalk/dark/css-vars.css'
import CaseDetailsMetadata from './components/CaseDetailsMetadata.vue'
import CaseReports from './components/CaseReports.vue'
import './styles/mermaid.scss'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.provide(ID_INJECTION_KEY, { prefix: 1024, current: 0 })
    app.provide(ZINDEX_INJECTION_KEY, { current: 0 })
  },
  Layout: () =>
    h(ElConfigProvider, { locale: zhCn }, () =>
      h(DefaultTheme.Layout, null, {
        'doc-before': () => h(CaseDetailsMetadata),
        'doc-after': () => h(CaseReports),
      }),
    ),
} satisfies Theme
