<script setup lang="ts">
import type { data } from '@/theme/data/cases.data'
const props = defineProps<{ items: typeof data.cases }>()
const groups = computed(() => {
  const months = new Map<string, typeof data.cases>()
  for (const item of props.items) {
    const month = item.createdAt?.slice(0, 7) ?? ''
    const entries = months.get(month)
    if (entries) entries.push(item)
    else months.set(month, [item])
  }
  return months
})
</script>

<template>
  <div class="case-archive">
    <section v-for="[month, entries] in groups" :key="month">
      <h2>
        {{
          month
            ? `${month.slice(0, 4)} 年 ${Number(month.slice(5))} 月`
            : '日期未记录'
        }}
      </h2>
      <ElTimeline class="vp-raw">
        <ElTimelineItem v-for="item in entries" :key="item.caseKey">
          <div class="archive-heading">
            {{ item.stage === 'jira' ? '需求验收' : '稳定回归' }} ·
            <CaseKeyCopy :case-key="item.caseKey">{{ item.id }}</CaseKeyCopy> ·
            <a class="archive-case-link" :href="withBase(item.url)">{{
              item.title
            }}</a>
            <CasePlatforms :platforms="item.platforms" />
          </div>
          <CaseMetadata
            :jira-id="item.jiraId"
            :jira-url="item.jiraUrl"
            :category="item.category"
            :tags="item.tags"
            :created-at="item.createdAt"
          />
        </ElTimelineItem>
      </ElTimeline>
    </section>
    <ElEmpty
      v-if="!groups.size"
      description="暂无用例可归档"
      :image-size="64"
    />
  </div>
</template>

<style scoped lang="scss">
.case-archive :deep(.el-timeline) {
  padding: 12px 0 0;
}

.archive-heading {
  margin-bottom: 6px;
  color: var(--vp-c-brand-1);
  font-weight: 600;
}
</style>
