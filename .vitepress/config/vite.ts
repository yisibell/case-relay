import { fileURLToPath } from 'node:url'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import type { UserConfig } from 'vitepress'
import { elementPlusResolver } from '../shared/element-plus-resolver.ts'
import {
  allowReportRequest,
  reportEnvironment,
} from '../shared/report-scope.ts'

export function createViteConfig(base: string): UserConfig['vite'] {
  return {
    resolve: { tsconfigPaths: true },
    build: { copyPublicDir: false },
    plugins: [
      {
        name: 'case-relay:report-scope',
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
          new URL('../types/auto-imports.d.ts', import.meta.url),
        ),
        dtsMode: 'overwrite',
      }),
      Components({
        include: [/\.vue(?:\?|$)/, /\.md(?:\?|$)/],
        dirs: [fileURLToPath(new URL('../theme/components', import.meta.url))],
        resolvers: [elementPlusResolver],
        dts: fileURLToPath(
          new URL('../types/components.d.ts', import.meta.url),
        ),
      }),
    ],
    ssr: { noExternal: ['element-plus'] },
  }
}
