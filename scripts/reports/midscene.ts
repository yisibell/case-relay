import { readReport } from '../../.vitepress/shared/report-detail.ts'
import { readFrontmatter } from '../frontmatter.ts'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { IReportActionDump } from '@midscene/core'
import { imageSize } from 'image-size'
import minimist from 'minimist'
import { validName } from '../../config/test-target.ts'

interface EvidenceStep {
  title: string
  content: string
  screenshot: string
}

interface Evidence {
  environment: string
  id: string
  title: string
  steps: EvidenceStep[]
}

const usage =
  '用法：pnpm reports:midscene <验收报告.md 或 evidence.json> [--overwrite]'

function reportEvidence(source: string, file: string): Evidence {
  const fields = readFrontmatter(source)
  const { caseKey, batchId } = fields
  if (typeof caseKey !== 'string' || typeof batchId !== 'string' || !batchId)
    throw new Error('需要包含 caseKey 和 batchId 的验收报告')
  const path = caseKey + '_' + batchId + '.md'
  if (basename(file) !== basename(path))
    throw new Error('报告文件名与运行编号不一致')
  const report = readReport(fields, path)
  const steps = report.steps.flatMap((step, i) =>
    step.screenshot
      ? [
          {
            title: '第 ' + (i + 1) + ' 步 · ' + step.action,
            content: [
              report.executedAt,
              '预期：' + step.expected,
              '实际：' + step.actual,
              step.status,
            ].join('\n'),
            screenshot: step.screenshot,
          },
        ]
      : [],
  )
  if (!steps.length) throw new Error('验收报告没有可回放的步骤截图')
  return {
    environment: report.environment,
    id: batchId + '-' + caseKey.replaceAll('/', '-'),
    title: report.title,
    steps,
  }
}

async function run() {
  const args = minimist(process.argv.slice(2), {
    boolean: ['help', 'overwrite'],
    string: '_',
    unknown(argument) {
      if (argument.startsWith('-'))
        throw new Error(`未知选项：${argument}\n${usage}`)
      return true
    },
  })
  if (args.help) {
    console.log(usage)
    return
  }

  const [input] = args._
  if (typeof input !== 'string' || !input || args._.length !== 1) {
    throw new Error(usage)
  }

  const manifest = resolve(input)
  const source = await readFile(manifest, 'utf8')
  const evidence: Evidence =
    extname(manifest) === '.md'
      ? reportEvidence(source, manifest)
      : JSON.parse(source)
  if (!validName(evidence?.environment))
    throw new Error('证据 JSON 必须包含本轮执行环境 environment。')
  if (
    typeof evidence?.id !== 'string' ||
    !/^[a-z0-9][a-z0-9_-]{0,159}$/i.test(evidence.id) ||
    typeof evidence.title !== 'string' ||
    !evidence.title.trim() ||
    !Array.isArray(evidence.steps) ||
    !evidence.steps.length
  ) {
    throw new Error(
      '证据 JSON 必须包含有效的 id、title 和至少一个 steps 条目。',
    )
  }

  const steps = await Promise.all(
    evidence.steps.map(async (step, index) => {
      if (
        typeof step?.title !== 'string' ||
        !step.title.trim() ||
        typeof step.content !== 'string' ||
        typeof step.screenshot !== 'string'
      ) {
        throw new Error(`步骤 ${index + 1} 需要 title、content 和 screenshot。`)
      }
      const extension = extname(step.screenshot).toLowerCase()
      const mimeTypes: Record<string, string> = {
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
      }
      const mimeType = mimeTypes[extension]
      if (!mimeType)
        throw new Error(`截图格式须为 PNG 或 JPEG：${step.screenshot}`)
      const screenshot = await readFile(
        resolve(dirname(manifest), step.screenshot),
      )
      const { width, height } = imageSize(screenshot)
      return {
        title: step.title,
        content: step.content,
        shotSize: { width, height },
        screenshots: [
          {
            base64: `data:${mimeType};base64,${screenshot.toString('base64')}`,
          },
        ],
      }
    }),
  )

  const workDir = await mkdtemp(join(tmpdir(), 'case-relay-midscene-'))
  process.env.MIDSCENE_RUN_DIR = workDir

  try {
    const { Agent } = await import('@midscene/core/agent')
    const { exportReportArtifact, readReportDumpScripts } =
      await import('@midscene/core/report')
    const agent = new Agent(
      {
        interfaceType: 'static',
        screenshotBase64: async () => {
          throw new Error('请为报告步骤提供执行时已保存的截图。')
        },
        size: async () => {
          throw new Error('离线报告没有连接浏览器。')
        },
        actionSpace: () => [],
      },
      {
        generateReport: true,
        reportFileName: evidence.id,
        groupName: evidence.title,
        autoPrintReportMsg: false,
      },
    )

    try {
      for (const { title, content, screenshots } of steps) {
        await agent.recordToReport(title, { content, screenshots })
      }
    } finally {
      await agent.destroy()
    }

    if (!agent.reportFile) throw new Error('Midscene 未生成报告。')
    if (agent.metrics.calls !== 0) throw new Error('离线报告发生了模型调用。')

    const replay = await exportReportArtifact({
      reportPath: agent.reportFile,
      outputDir: workDir,
      reportFileName: evidence.id,
      outputFormat: 'single-html',
    })
    const [group, ...otherGroups] = readReportDumpScripts(replay)
    if (!group || otherGroups.length)
      throw new Error('Midscene 报告执行组格式不符合预期。')

    const dump: IReportActionDump = JSON.parse(group.content)
    if (dump.executions.length !== steps.length) {
      throw new Error('Midscene 报告中的执行步骤与证据不一致。')
    }

    // Replay uses even holds so each checkpoint stays readable. Observation times live in the evidence text.
    const holdMs = 1200
    const origin = dump.executions[0].logTime
    dump.executions.forEach((execution, index) => {
      const start = origin + index * holdMs
      execution.logTime = start
      for (const task of execution.tasks) {
        // Screenshot log entries omit the viewport metadata required by the player.
        Object.assign(task, { uiContext: { shotSize: steps[index].shotSize } })
        task.timing = {
          ...task.timing,
          start,
          end: start + holdMs,
          cost: holdMs,
        }
        for (const entry of task.recorder ?? []) entry.ts = start
      }
    })

    const html = await readFile(replay, 'utf8')
    const groupMarkup = group.openTag + group.content
    if (!html.includes(groupMarkup))
      throw new Error('未找到 Midscene 回放数据块。')
    const replayData = JSON.stringify(dump).replaceAll('<', '\\u003c')
    await writeFile(
      replay,
      html.replace(groupMarkup, () => group.openTag + replayData),
    )

    const published = await exportReportArtifact({
      reportPath: replay,
      outputDir: join(
        fileURLToPath(
          new URL('../../docs/public/midscene-reports/', import.meta.url),
        ),
        evidence.environment,
      ),
      reportFileName: evidence.id,
      outputFormat: 'single-html',
      overwrite: args.overwrite === true,
    })
    console.log(
      'replayUrl: /midscene-reports/' +
        evidence.environment +
        '/' +
        basename(published),
    )
    console.log(`Midscene 报告已导出（模型调用 0 次）：${published}`)
  } finally {
    await rm(workDir, { recursive: true, force: true })
  }
}

await run()
