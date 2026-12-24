<script setup lang="ts">
import type { data } from '#@/theme/data/cases.data.ts'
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
    <ElCard
      v-for="[month, entries] in groups"
      :key="month"
      class="month"
      shadow="never"
    >
      <template #header>
        <h2>
          {{
            month
              ? `${month.slice(0, 4)} 年 ${Number(month.slice(5))} 月`
              : '日期未记录'
          }}
        </h2>
      </template>
      <article v-for="item in entries" :key="item.caseKey">
        <div class="archive-heading">
          <ElTag
            size="small"
            :type="item.stage === 'jira' ? 'warning' : 'success'"
            effect="plain"
          >
            {{ item.stage === 'jira' ? '需求验收' : '稳定回归' }}
          </ElTag>
          <a class="archive-case-link" :href="withBase(item.url)">{{
            item.title
          }}</a>
          <CaseKeyCopy :case-key="item.caseKey" compact>{{
            item.id
          }}</CaseKeyCopy>
          <CasePlatforms :platforms="item.platforms" />
        </div>
        <CaseMetadata
          compact
          :jira-id="item.jiraId"
          :jira-url="item.jiraUrl"
          :category="item.category"
          :tags="item.tags"
          :created-at="item.createdAt"
        />
      </article>
    </ElCard>
    <ElEmpty
      v-if="!groups.size"
      description="暂无用例可归档"
      :image-size="64"
    />
  </div>
</template>

<style scoped lang="scss">
.month {
  --el-card-padding: 0;
  --el-card-bg-color: var(--vp-c-bg);
  --el-card-border-color: var(--vp-c-divider);
  margin-top: 20px;
  border-radius: 10px;

  h2 {
    margin: 0;
    padding: 12px 18px;
    background: var(--vp-c-bg-soft);
    color: var(--vp-c-text-1);
    font-size: 16px;
    font-weight: 600;
  }
}

article {
  padding: 14px 18px;
  overflow-wrap: anywhere;

  & + article {
    border-top: 1px solid var(--vp-c-divider);
  }

  &:hover,
  &:focus-within {
    background: var(--vp-c-bg-soft);
  }
}

.archive-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
  margin-bottom: 8px;
}

.archive-case-link {
  color: var(--vp-c-text-1);
  font-weight: 600;
  text-decoration: none;

  &:hover,
  &:focus-visible {
    color: var(--vp-c-brand-1);
    text-decoration: underline;
  }

  @container (max-width: 540px) {
    order: -1;
    width: 100%;
  }
}
</style>
