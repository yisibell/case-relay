function readText(value: unknown): string | undefined {
  return typeof value === 'string' ? value.trim() || undefined : undefined
}

export function readCaseFrontmatter(
  frontmatter: Record<string, unknown>,
  directories: readonly string[] = [],
) {
  const title = readText(frontmatter.title)
  if (!title) throw new Error('用例缺少 title：' + directories.join('/'))
  const values: unknown = frontmatter.environments ?? []
  if (!Array.isArray(values) || values.some((env) => !readText(env)))
    throw new Error('environments 应为环境名数组：' + title)
  const environments: string[] = values.map((env) => env.trim())
  const [stage, scope] = directories
  const category =
    readText(frontmatter.category) ??
    (stage === 'regression' ? scope : undefined)
  const jiraId = stage === 'jira' ? scope : readText(frontmatter.jiraId)
  const tags: unknown[] = Array.isArray(frontmatter.tags)
    ? frontmatter.tags
    : []

  return {
    title,
    environments,
    jiraId: jiraId && /^[A-Z][A-Z0-9_]*-\d+$/.test(jiraId) ? jiraId : undefined,
    category: category ?? 'unclassified',
    tags: [
      ...new Set(tags.map(readText).filter((tag): tag is string => !!tag)),
    ],
    summary: readText(frontmatter.summary),
  }
}
