function readText(value: unknown): string | undefined {
  return typeof value === 'string' ? value.trim() || undefined : undefined
}

export function readCaseFrontmatter(
  frontmatter: Record<string, unknown>,
  directories: readonly string[] = [],
) {
  const [projectDirectory, businessDirectory] = directories
  const project =
    readText(frontmatter.project) ?? projectDirectory ?? 'unclassified'
  const category = [readText(frontmatter.category), businessDirectory].find(
    (value) => value && value !== project && value !== projectDirectory,
  )
  const jiraId = readText(frontmatter.jiraId)
  const tags: unknown[] = Array.isArray(frontmatter.tags)
    ? frontmatter.tags
    : []

  return {
    project,
    jiraId: jiraId && /^[A-Z][A-Z0-9_]*-\d+$/.test(jiraId) ? jiraId : undefined,
    category: category ?? 'unclassified',
    tags: [
      ...new Set(tags.map(readText).filter((tag): tag is string => !!tag)),
    ],
    summary: readText(frontmatter.summary),
  }
}
