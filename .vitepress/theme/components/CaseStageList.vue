<script setup lang="ts">
import type { data } from '#@/theme/data/cases.data.ts'
import labels from '#@@/docs/cases/regression/_sidebar.json'

defineProps<{ sections: Map<string, typeof data.cases> }>()
const names: Record<string, string> = labels
function groupName(path: string) {
  const [feature, subfeature] = path.split('/')
  return [names[feature] ?? feature, names[path] ?? subfeature].join(' / ')
}
</script>

<template>
  <ElCard
    v-for="[directory, rows] in sections"
    :key="directory"
    class="case-panel"
    shadow="never"
  >
    <template #header>
      <div class="panel-heading">
        <CaseJiraReference
          v-if="rows[0].stage === 'jira'"
          :id="directory"
          :url="rows.find((item) => item.jiraUrl)?.jiraUrl"
        />
        <strong v-else>{{ groupName(directory) }}</strong>
        <span>{{ rows.length }} 条</span>
      </div>
    </template>
    <article v-for="item in rows" :key="item.caseKey" class="case-row">
      <div class="heading">
        <a class="title" :href="withBase(item.url)">{{ item.title }}</a>
        <div class="identifiers">
          <CaseKeyCopy :case-key="item.caseKey" compact>{{
            item.id
          }}</CaseKeyCopy><CasePlatforms :platforms="item.platforms" />
        </div>
      </div>
      <p v-if="item.summary" class="summary">{{ item.summary }}</p>
      <CaseMetadata
        :category="item.category"
        :tags="item.tags"
        :created-at="item.createdAt"
        :last-updated="item.lastUpdated"
        :jira-id="item.stage === 'regression' ? item.jiraId : undefined"
        :jira-url="item.jiraUrl"
        compact
      />
    </article>
  </ElCard>
</template>

<style scoped lang="scss">
.case-panel {
  --el-card-padding: 0;
  --el-card-bg-color: var(--vp-c-bg);
  --el-card-border-color: var(--vp-c-divider);
  margin-bottom: 20px;
  border-radius: 10px;
  :deep(.el-card__header) {
    padding: 0;
  }
}
.identifiers {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.heading {
  flex-wrap: wrap;
}
.panel-heading,
.heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}
.panel-heading {
  background: var(--vp-c-bg-soft);
  padding: 10px 18px;
  font-size: 14px;
  :deep(.case-jira-reference) {
    color: var(--vp-c-text-1);
    font-size: 14px;
    font-weight: 600;
  }
  > span:last-child {
    color: var(--vp-c-text-2);
    font-size: 13px;
    white-space: nowrap;
  }
}
.case-row {
  padding: 16px 18px;
  position: relative;
  color: var(--vp-c-text-1);
  transition: background-color 0.15s;
  & + & {
    border-top: 1px solid var(--vp-c-divider);
  }
  &:hover {
    background: var(--vp-c-default-soft);
  }
  &:hover .title {
    color: var(--vp-c-brand-1);
  }
  :deep(.case-id),
  :deep(.case-metadata a) {
    position: relative;
  }
  :deep(.case-id) {
    white-space: nowrap;
  }
  :deep(.case-metadata) {
    margin-top: 10px;
  }
}
.title {
  font-size: 16px;
  font-weight: 600;
  color: inherit;
  text-decoration: none;
  line-height: 1.5;
  overflow-wrap: anywhere;
  &::after {
    position: absolute;
    inset: 0;
    content: '';
  }
}
.case-row .summary {
  margin: 5px 0 0;
  color: var(--vp-c-text-2);
  font-size: 14px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
@media (max-width: 639px) {
  .case-row,
  .panel-heading {
    padding: 12px;
  }
  .title {
    font-size: 15px;
  }
  .heading {
    gap: 8px;
  }
}
</style>
