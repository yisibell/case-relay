import { parse, stringify } from 'yaml'

export function readFrontmatter(source: string): Record<string, unknown> {
  const header =
    /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(source)
  const data = header && parse(header[1])
  if (!data || typeof data !== 'object' || Array.isArray(data))
    throw new Error('缺少有效的 YAML Frontmatter')
  return data
}

export function markdown(fields: Record<string, unknown>, body = '') {
  const header = stringify(fields, {
    lineWidth: 0,
    defaultKeyType: 'PLAIN',
    defaultStringType: 'QUOTE_SINGLE',
  })
  return '---\n' + header + '---\n' + (body ? '\n' + body : '')
}
