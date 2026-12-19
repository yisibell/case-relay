<script setup lang="ts">
import { data as cases } from '../data/cases.data'

const groups = new Map<string, typeof cases>()
for (const item of cases) {
  const month = item.createdAt?.slice(0, 7) ?? ''
  const entries = groups.get(month)
  if (entries) entries.push(item)
  else groups.set(month, [item])
}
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
        <ElTimelineItem v-for="item in entries" :key="item.id">
          <a class="archive-case-link" :href="withBase(item.url)"
            >{{ item.id }} · {{ item.title }}</a
          >
          <CaseMetadata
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

.archive-case-link {
  display: inline-block;
  margin-bottom: 6px;
  color: var(--vp-c-brand-1);
  font-weight: 600;
}
</style>
