<script setup lang="ts">
import type { DefaultTheme } from 'vitepress'

const props = defineProps<{
  category: string
  tags: string[]
  createdAt?: string
  lastUpdated?: number
  jiraId?: string
  jiraUrl?: string
  compact?: boolean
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
  <div class="case-metadata" :class="{ compact }">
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
    <span
      v-if="compact"
      class="dates"
      :title="formattedUpdate ? '最后更新 ' + formattedUpdate : undefined"
    >
      <template v-if="createdAt"
        >创建于 <time :datetime="createdAt">{{ createdAt }}</time></template
      >
      <template v-else>{{ formattedUpdate }}</template>
    </span>
    <span v-else-if="createdAt"
      >创建于 <time :datetime="createdAt">{{ createdAt }}</time></span
    >
    <span v-else>日期未记录</span>
    <span v-if="updatedAt && !compact">
      {{ theme.lastUpdated?.text || '最后更新' }}
      <time :datetime="updatedAt.toISOString()">{{ formattedUpdate }}</time>
    </span>
    <a
      class="category-link"
      :href="withBase(`/categories/?category=${encodeURIComponent(category)}`)"
      :aria-label="'查看分类 ' + category"
      :title="'查看分类 ' + category"
      target="_self"
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.3"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path
          d="M1.5 4A1.5 1.5 0 0 1 3 2.5h3L8 5h5A1.5 1.5 0 0 1 14.5 6.5V12a1.5 1.5 0 0 1-1.5 1.5H3A1.5 1.5 0 0 1 1.5 12Z"
        />
      </svg>
      <span>{{ category }}</span>
    </a>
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

  .category-link {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    max-width: 100%;
    padding: 0 7px;
    border-radius: 5px;
    background: var(--vp-c-default-soft);
    color: var(--vp-c-text-2);
    font-size: 12px;
    line-height: 20px;
    text-decoration: none;
    overflow-wrap: anywhere;

    svg {
      flex: none;
    }

    &:hover,
    &:focus-visible {
      background: var(--vp-c-brand-soft);
      color: var(--vp-c-brand-1);
    }
  }
}

.case-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
  min-width: 0;
}
.compact {
  font-size: 12px;
  gap: 6px 12px;
  .dates {
    order: 1;
    margin-left: auto;
  }
  a {
    text-decoration: none;
  }
  @media (max-width: 639px) {
    .dates {
      margin-left: 0;
    }
  }
}
</style>
