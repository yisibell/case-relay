<script setup lang="ts">
defineProps<{ id: string; url?: string }>()
</script>

<template>
  <a
    v-if="url"
    :href="url"
    class="case-jira-reference"
    :aria-label="`Jira ${id}`"
  >
    {{ id }} <span aria-hidden="true" class="case-jira-arrow">↗</span>
  </a>
  <span v-else class="case-jira-reference">{{ id }}</span>
</template>

<style scoped lang="scss">
.case-jira-reference {
  color: var(--vp-c-text-2);
  font-family: var(--vp-font-family-mono);
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
}

a.case-jira-reference {
  color: var(--vp-c-brand-1);
  text-decoration: none;
  text-underline-offset: 3px;

  &:hover,
  &:focus-visible {
    text-decoration: underline;
  }
}

.case-jira-arrow {
  font-family: var(--vp-font-family-base);
  font-size: 11px;
}
</style>
