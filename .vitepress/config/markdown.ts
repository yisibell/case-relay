import { createMermaid } from 'mermaid'
import type { UserConfig } from 'vitepress'

const mermaid = createMermaid()
mermaid.initialize({
  theme: 'neutral',
  deterministic: true,
  output: { cssVariables: false },
})
await mermaid.preload({ types: ['flowchart'], themes: ['neutral'] })

export const markdown: UserConfig['markdown'] = {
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
}
