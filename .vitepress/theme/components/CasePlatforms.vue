<script setup lang="ts">
import type { Platform } from '#@/shared/case-frontmatter.ts'
defineProps<{ platforms: Platform[] }>()
</script>

<template>
  <span class="platforms" aria-label="适用平台">
    <ElTag
      v-for="platform in platforms"
      :key="platform"
      :type="platform === 'pc' ? 'info' : 'primary'"
      size="small"
      effect="plain"
    >
      <svg
        viewBox="0 0 16 16"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        stroke-width="1.4"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <g v-if="platform === 'pc'">
          <rect x="1.5" y="2" width="13" height="9" rx="1.5" />
          <path d="M8 11v3M5 14h6" />
        </g>
        <g v-else>
          <rect x="4" y="1" width="8" height="14" rx="1.5" />
          <path d="M7.5 12.5h1" />
        </g></svg
      >{{ platform.toUpperCase() }}
    </ElTag>
    <ElTag v-if="!platforms.length" type="info" size="small" effect="plain"
      >未指定</ElTag
    >
  </span>
</template>

<style scoped lang="scss">
.platforms,
.platforms :deep(.el-tag__content) {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  vertical-align: middle;
}
</style>
