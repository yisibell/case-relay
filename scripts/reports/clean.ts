import { fileURLToPath } from 'node:url'
import { execa } from 'execa'
import minimist from 'minimist'

async function run() {
  const argv = process.argv.slice(2)
  const args = minimist(argv, {
    string: 'env',
    boolean: ['all', 'dry-run', 'help'],
  })
  const usage = '用法：pnpm reports:clean [--env <环境> | --all] [--dry-run]'
  if (args.help) {
    console.log(usage)
    return
  }
  if (
    args._.length ||
    (argv.includes('--dry-run') && !args['dry-run']) ||
    (argv.includes('--all') && !args.all) ||
    argv.some(
      (arg) =>
        arg.startsWith('-') && !/^(--env(?:=.*)?|--all|--dry-run)$/.test(arg),
    ) ||
    (args.env !== undefined &&
      (args.all || typeof args.env !== 'string' || !args.env))
  )
    throw new Error(usage)

  // node-config 在首次加载时确定环境，每个子进程读取独立的覆盖配置。
  const selected: string = args.env || process.env.NODE_ENV || 'development'
  process.env.NODE_CONFIG_ENV = selected
  const { listEnvironments, validateEnvironment } =
    await import('#@@/config/test-target.ts')
  if (args.all) {
    for (const environment of listEnvironments()) {
      await execa(
        process.execPath,
        [
          '--import',
          import.meta.resolve('tsx'),
          fileURLToPath(import.meta.url),
          '--env',
          environment,
          ...(args['dry-run'] ? ['--dry-run'] : []),
        ],
        { stdio: 'inherit' },
      )
    }
    return
  }
  validateEnvironment(selected)
  const { default: config } = await import('#@@/config/environment.ts')
  const { cleanReports } = await import('#@@/scripts/reports/retention.ts')
  cleanReports(process.cwd(), selected, config.get('reports'), args['dry-run'])
}

await run()
