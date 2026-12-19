<script setup lang="ts">
import { data as reports } from '../data/case-reports.data'

const { page } = useData()
const caseId = computed(
  () =>
    page.value.relativePath.match(
      /^cases\/(?:[^/]+\/)+(CASE-\d{4,})\.md$/,
    )?.[1],
)
const related = computed(() =>
  caseId.value ? (reports[caseId.value] ?? []) : [],
)
</script>

<template>
  <section v-if="caseId" class="vp-doc" aria-labelledby="case-reports">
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
