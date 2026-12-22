import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

// node-config 在首次导入时读取目录和 NODE_ENV。
process.env.NODE_CONFIG_DIR ??= fileURLToPath(
  new URL('./env/', import.meta.url),
)
const config: typeof import('config') = createRequire(import.meta.url)('config')

export default config
