import { execa } from 'execa'

async function run() {
  const result = await execa(
    'tsx',
    ['--test', ...process.argv.slice(2), 'tests/unit/**/*.test.ts'],
    { stdio: 'inherit', reject: false },
  )
  process.exitCode = result.exitCode ?? 1
}

await run()
