import assert from 'node:assert/strict'
import { test } from 'node:test'
import { markdown, readFrontmatter } from '../../scripts/frontmatter.ts'
import { readCaseFrontmatter } from '../../.vitepress/shared/case-frontmatter.ts'
test('正文标题、环境和 YAML 分隔线不影响用例元数据', () => {
  const fields = {
    title: '修改: #1',
    environments: ['ft', 'pre'],
    tags: ['编辑'],
  }
  const source = markdown(
    fields,
    '# CASE-9999 另一标题\n\n- 适用环境：production\n\n---\n\n::: tip\n自由正文\n:::\n',
  )
  const data = readCaseFrontmatter(
    readFrontmatter(source.replaceAll('\n', '\r\n')),
    ['jira', 'ABC-1'],
  )
  assert.equal(data.title, fields.title)
  assert.equal(data.jiraId, 'ABC-1')
  assert.deepEqual(data.environments, fields.environments)
})
test('环境范围可省略，标题必填，拒绝无效环境格式', () => {
  for (const environments of [undefined, null, []])
    assert.deepEqual(
      readCaseFrontmatter({ title: '标题', environments }).environments,
      [],
    )
  assert.throws(() =>
    readCaseFrontmatter({ title: '标题', environments: [' '] }),
  )
  assert.throws(() => readCaseFrontmatter({ environments: ['ft'] }))
  assert.throws(() =>
    readCaseFrontmatter({ title: '标题', environments: 'ft' }),
  )
  assert.throws(() => readFrontmatter('# 标题'))
})
