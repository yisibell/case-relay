import { execa } from 'execa'
import minimist from 'minimist'
import config from '../../config/environment.ts'
import { validateEnvironment } from '../../config/test-target.ts'

async function run() {
  const args = process.argv.slice(2)
  const { env } = minimist(args, { string: 'env' })
  if (env !== undefined) {
    if (typeof env !== 'string' || !env)
      throw new Error('请用 --env 指定一个环境')
    const index = args.findIndex(
      (arg) => arg === '--env' || arg.startsWith('--env='),
    )
    args.splice(index, args[index] === '--env' ? 2 : 1)
  }

  const environment = env ?? config.util.getEnv('NODE_ENV')
  validateEnvironment(environment)

  await execa('tsx', ['scripts/reports/clean.ts', '--env', environment], {
    stdio: 'inherit',
  })

  // VitePress 构建时会设置 NODE_ENV=production，单独指定 node-config 的环境。
  const result = await execa('vitepress', ['build', ...args], {
    env: { NODE_CONFIG_ENV: environment },
    stdio: 'inherit',
    reject: false,
  })
  process.exitCode = result.exitCode ?? 1
}

await run()
