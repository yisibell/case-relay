import type { ComponentResolver } from 'unplugin-vue-components'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

const [resolveElementPlus] = ElementPlusResolver({
  importStyle: 'sass',
  directives: false,
})

const componentEntries: Record<string, string> = {
  ElAlert: 'alert',
  ElBreadcrumb: 'breadcrumb',
  ElBreadcrumbItem: 'breadcrumb',
  ElButton: 'button',
  ElDescriptions: 'descriptions',
  ElDescriptionsItem: 'descriptions',
  ElImage: 'image',
  ElTable: 'table',
  ElTableColumn: 'table',
  ElImageViewer: 'image-viewer',
  ElCard: 'card',
  ElEmpty: 'empty',
  ElInput: 'input',
  ElOption: 'select',
  ElPagination: 'pagination',
  ElSelect: 'select',
  ElTag: 'tag',
  ElTooltip: 'tooltip',
  ElTimeline: 'timeline',
  ElTimelineItem: 'timeline',
}

export const elementPlusResolver: ComponentResolver = {
  type: 'component',
  async resolve(name) {
    const component = await (typeof resolveElementPlus === 'function'
      ? resolveElementPlus(name)
      : resolveElementPlus.resolve(name))
    const entry = componentEntries[name]

    // Keep the resolver's Sass imports and use the individual component entry.
    return entry && component && typeof component !== 'string'
      ? { ...component, from: `element-plus/es/components/${entry}/index.mjs` }
      : component
  },
}
