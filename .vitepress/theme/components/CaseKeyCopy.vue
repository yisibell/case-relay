<script setup lang="ts">
import { ElMessage } from 'element-plus/es/components/message/index.mjs'
import 'element-plus/es/components/message/style/index'

const props = defineProps<{ caseKey: string; compact?: boolean }>()
// 静态页面没有弹层容器，挂载后再把提示移到卡片外。
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})

async function copyCaseKey() {
  try {
    await navigator.clipboard.writeText(props.caseKey)
  } catch {
    ElMessage.error({ message: '复制失败，请检查剪贴板权限', grouping: true })
    return
  }
  ElMessage.success({ message: '已复制', duration: 1500, grouping: true })
}
</script>

<template>
  <ElTooltip
    :teleported="mounted"
    :content="caseKey"
    placement="top"
    :show-after="150"
    :trigger-keys="[]"
    :trigger="['hover', 'focus']"
  >
    <button
      type="button"
      class="case-id"
      :class="{ compact }"
      :aria-label="'复制 caseKey ' + caseKey"
      @click="copyCaseKey"
    >
      <slot />
    </button>
  </ElTooltip>
</template>

<style scoped lang="scss">
.case-id {
  cursor: copy;
  font: inherit;
  color: inherit;
  letter-spacing: inherit;
  &.compact {
    color: var(--vp-c-text-2);
    font-family: var(--vp-font-family-mono);
    font-size: 13px;
  }

  &:hover,
  &:focus-visible {
    text-decoration: underline;
  }
}
</style>
