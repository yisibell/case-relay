function readText(value: unknown): string | undefined {
  return typeof value === 'string' ? value.trim() || undefined : undefined
}

export function readCaseFrontmatter(
  frontmatter: Record<string, unknown>,
  directories: readonly string[] = [],
) {
  const [stage, scope] = directories
  const category =
    readText(frontmatter.category) ??
    (stage === 'regression' ? scope : undefined)
  const jiraId = stage === 'jira' ? scope : readText(frontmatter.jiraId)
  const tags: unknown[] = Array.isArray(frontmatter.tags)
    ? frontmatter.tags
    : []

  return {
    jiraId: jiraId && /^[A-Z][A-Z0-9_]*-\d+$/.test(jiraId) ? jiraId : undefined,
    category: category ?? 'unclassified',
    tags: [
      ...new Set(tags.map(readText).filter((tag): tag is string => !!tag)),
    ],
    summary: readText(frontmatter.summary),
  }
}
