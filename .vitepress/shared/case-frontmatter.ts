function readText(value: unknown): string | undefined {
  return typeof value === 'string' ? value.trim() || undefined : undefined
}

export function readCaseFrontmatter(
  frontmatter: Record<string, unknown>,
  directory?: string,
) {
  const jiraId = readText(frontmatter.jiraId)
  const tags: unknown[] = Array.isArray(frontmatter.tags)
    ? frontmatter.tags
    : []

  return {
    jiraId: jiraId && /^JJSTD-\d+$/.test(jiraId) ? jiraId : undefined,
    category: readText(frontmatter.category) ?? directory ?? 'unclassified',
    tags: [
      ...new Set(tags.map(readText).filter((tag): tag is string => !!tag)),
    ],
    summary: readText(frontmatter.summary),
  }
}
