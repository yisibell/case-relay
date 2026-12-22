import { fileURLToPath } from 'node:url'
import { execa } from 'execa'
import minimist from 'minimist'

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
  const result = await execa(
    process.execPath,
    [
      '--import',
      import.meta.resolve('tsx'),
      fileURLToPath(new URL('./check.ts', import.meta.url)),
      '--new',
      ...(env ? ['--env', env] : []),
      ...args,
    ],
    {
      env: {
        NODE_ENV: env ?? process.env.NODE_ENV,
        NODE_CONFIG_ENV: undefined,
      },
      stdio: 'inherit',
      reject: false,
    },
  )
  process.exitCode = result.exitCode ?? 1
}

await run()
