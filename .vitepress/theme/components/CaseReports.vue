<script setup lang="ts">
import { data as reports } from '../data/case-reports.data'

import { data } from '../data/cases.data'
const { page } = useData()
const caseKey = computed(
  () =>
    page.value.relativePath.match(
      /^cases\/((?:[^/]+\/)+CASE-\d{4,})\.md$/,
    )?.[1],
)
const related = computed(() =>
  caseKey.value ? (reports[caseKey.value] ?? []) : [],
)
const linked = computed(() => {
  const current = data.cases.find((c) => c.caseKey === caseKey.value)
  if (!current) return []
  return data.cases.filter(
    (c) =>
      current.sources.includes(c.caseKey) ||
      c.sources.includes(current.caseKey),
  )
})
</script>

<template>
  <section v-if="linked.length" class="vp-doc">
    <h2>关联用例</h2>
    <ul>
      <li v-for="item in linked" :key="item.caseKey">
        <a :href="withBase(item.url)">{{ item.caseKey }} · {{ item.title }}</a>
      </li>
    </ul>
  </section>
  <section v-if="caseKey" class="vp-doc" aria-labelledby="case-reports">
    <h2 id="case-reports">关联测试报告</h2>
    <ul v-if="related.length">
      <li v-for="report in related" :key="report.url">
        <a :href="withBase(report.url)">
          <template v-if="report.environment"
            >{{ report.environment }} ·
          </template>
          {{ report.executedAt }}
        </a>
        <span v-if="report.status"> · {{ report.status }}</span>
      </li>
    </ul>
    <p v-else>暂无测试报告。</p>
  </section>
</template>
