<script setup lang="ts">
import type { DefaultTheme } from 'vitepress'
import { categoryLabel } from '../../config/labels'

const props = defineProps<{
  category: string
  tags: string[]
  createdAt?: string
  lastUpdated?: number
  jiraId?: string
  jiraUrl?: string
}>()
const { lang, theme } = useData<DefaultTheme.Config>()
const updatedAt = computed(() =>
  props.lastUpdated ? new Date(props.lastUpdated) : undefined,
)
const formattedUpdate = computed(() =>
  updatedAt.value
    ? new Intl.DateTimeFormat(
        lang.value,
        theme.value.lastUpdated?.formatOptions,
      ).format(updatedAt.value)
    : '',
)
</script>

<template>
  <div class="case-metadata">
    <div v-if="tags.length" class="case-badges">
      <a
        v-for="tag in tags"
        :key="tag"
        :href="withBase(`/tags/?tag=${encodeURIComponent(tag)}`)"
        target="_self"
      >
        <ElTag size="small" effect="light">{{ tag }}</ElTag>
      </a>
    </div>
    <CaseJiraReference v-if="jiraId" :id="jiraId" :url="jiraUrl" />
    <span v-if="createdAt"
      >创建于 <time :datetime="createdAt">{{ createdAt }}</time></span
    >
    <span v-else>日期未记录</span>
    <span v-if="updatedAt">
      {{ theme.lastUpdated?.text || '最后更新' }}
      <time :datetime="updatedAt.toISOString()">{{ formattedUpdate }}</time>
    </span>
    <span
      >分类
      <a
        :href="
          withBase(`/categories/?category=${encodeURIComponent(category)}`)
        "
        target="_self"
        >{{ categoryLabel(category) }}</a
      ></span
    >
  </div>
</template>

<style scoped lang="scss">
.case-metadata {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 14px;
  color: var(--vp-c-text-2);
  font-size: 13px;

  a {
    color: var(--vp-c-brand-1);
  }
}

.case-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
  min-width: 0;
}
</style>
