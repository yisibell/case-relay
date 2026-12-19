export function readReportExecutionTime(header: string, slug: string) {
  const recorded = header.match(/^- 执行时间[：:][ \t]*([^\r\n]+)/m)?.[1].trim()
  if (recorded) return recorded

  const timestamp = slug.match(
    /(?:^|_)(\d{4})-?(\d{2})-?(\d{2})[-_](\d{2})(\d{2})(\d{2})(?=$|[-_])/,
  )
  if (!timestamp) return

  const [, year, month, day, hours, minutes, seconds] = timestamp
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}
