<script setup lang="ts">
import { data } from '../data/cases.data'
const cases = data.cases

const { page } = useData()
const byPath = new Map(
  cases.map((item) => [item.url.replace(/\.html$/, ''), item]),
)
const current = computed(() =>
  byPath.get(`/${page.value.relativePath.replace(/\.md$/, '')}`),
)
</script>

<template>
  <CaseMetadata
    v-if="current"
    class="detail-metadata"
    :category="current.category"
    :tags="current.tags"
    :created-at="current.createdAt"
    :jira-id="current.jiraId"
    :jira-url="current.jiraUrl"
  />
</template>

<style scoped lang="scss">
.detail-metadata {
  margin-bottom: 16px;
}
</style>
