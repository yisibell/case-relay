import { isPlatform } from '#@/shared/case-frontmatter.ts'
export interface ReportStep {
  action: string
  expected: string
  actual: string
  status: 'PASS' | 'FAIL' | 'BLOCKED'
  screenshot?: string
}

function readSteps(
  value: unknown,
  path: string,
  result: unknown,
): ReportStep[] {
  if (value === undefined) return []
  if (!Array.isArray(value) || !value.length)
    throw new Error('steps 必须是非空数组：' + path)
  const prefix = './assets/' + path.split('/').at(-1)!.slice(0, -3) + '/'
  const steps = value.map((step, i): ReportStep => {
    const { action, expected, actual, status, screenshot } = step ?? {}
    if (
      [action, expected, actual].some(
        (v) => typeof v !== 'string' || !v.trim(),
      ) ||
      !['PASS', 'FAIL', 'BLOCKED'].includes(status)
    )
      throw new Error(
        path + ' 第 ' + (i + 1) + ' 步缺少操作、预期、实际结果或有效状态',
      )
    if (
      screenshot !== undefined &&
      (typeof screenshot !== 'string' ||
        !screenshot.startsWith(prefix) ||
        !/^[-\w.\u4e00-\u9fff]+\.(png|jpe?g)$/i.test(
          screenshot.slice(prefix.length),
        ))
    )
      throw new Error('截图应位于 ' + prefix + ' 且使用 PNG 或 JPEG：' + path)
    return { action, expected, actual, status, screenshot }
  })
  const outcome = steps.some((s) => s.status === 'FAIL')
    ? 'FAIL'
    : steps.some((s) => s.status === 'BLOCKED')
      ? 'BLOCKED'
      : 'PASS'
  if (result !== outcome) throw new Error('报告状态与步骤结果不一致：' + path)
  return steps
}

export function readReport(fields: Record<string, unknown>, path: string) {
  const {
    title,
    caseKey,
    environment,
    executedAt,
    site,
    status,
    tool,
    batchId,
    duration,
    attempts,
    actualResult,
    evidence,
    failureReason,
    reportUrl,
    replayUrl,
  } = fields
  const batch = path.startsWith('batches/')
  const time =
    executedAt instanceof Date ? executedAt.toISOString() : executedAt
  if (
    typeof title !== 'string' ||
    !title.trim() ||
    typeof environment !== 'string' ||
    typeof site !== 'string' ||
    typeof time !== 'string' ||
    !Number.isFinite(Date.parse(time))
  )
    throw new Error('无效的报告 Frontmatter：' + path)
  const key = typeof caseKey === 'string' ? caseKey : undefined
  if (batch) {
    if (
      !batchId ||
      key ||
      path !== 'batches/' + batchId + '.md' ||
      typeof fields.total !== 'number' ||
      typeof fields.completed !== 'number'
    )
      throw new Error('无效的批次：' + path)
  } else if (
    !key ||
    !path.startsWith(key + '_') ||
    !/^(jira|regression)\/[\w/-]+\/CASE-\d+$/.test(key) ||
    typeof status !== 'string' ||
    !['PASS', 'FAIL', 'BLOCKED', 'FLAKY'].includes(status) ||
    typeof tool !== 'string' ||
    !tool.trim()
  )
    throw new Error('无效的用例报告：' + path)
  const steps = readSteps(fields.steps, path, status)
  const actions: { url: string; label: string }[] = []
  for (const [url, prefix, label] of [
    [reportUrl, 'playwright-reports', '查看 Playwright 报告'],
    [replayUrl, 'midscene-reports', '查看 Midscene 回放'],
  ] as const) {
    if (url == null) continue
    if (
      typeof url !== 'string' ||
      !url.startsWith('/' + prefix + '/' + environment + '/') ||
      url.includes('..') ||
      url.includes('\\')
    )
      throw new Error('无效的附件路径：' + path)
    actions.push({ url, label })
  }
  return {
    title,
    caseKey: key,
    environment,
    executedAt: time,
    site,
    status: typeof status === 'string' ? status : undefined,
    tool: typeof tool === 'string' ? tool : undefined,
    attempts,
    actualResult,
    evidence,
    failure: typeof failureReason === 'string' ? failureReason : undefined,
    actions,
    steps,
    platform: isPlatform(fields.platform) ? fields.platform : undefined,
    testLocation:
      typeof fields.testLocation === 'string' ? fields.testLocation : undefined,
    stage: key?.split('/')[0] ?? 'batches',
    id: key?.split('/').at(-1),
    duration:
      typeof duration === 'number'
        ? duration >= 1000
          ? (duration / 1000).toFixed(2) + ' s'
          : duration + ' ms'
        : undefined,
    progress: batch
      ? fields.completed +
        ' / ' +
        fields.total +
        (fields.batch ? '，当前第 ' + fields.batch + ' 批' : '')
      : undefined,
    summary: batch
      ? 'PASS ' +
        fields.PASS +
        ' · FAIL ' +
        fields.FAIL +
        ' · BLOCKED ' +
        fields.BLOCKED +
        ' · 待执行 ' +
        fields.remaining
      : undefined,
  }
}
