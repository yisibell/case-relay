<script setup lang="ts">
import type { DefaultTheme } from 'vitepress'

defineProps<{ items: DefaultTheme.SidebarItem[] }>()
</script>

<template>
  <ul v-if="items.length">
    <li v-for="item in items" :key="item.link ?? item.text">
      <a
        v-if="item.link"
        :href="
          withBase(item.link.endsWith('/') ? item.link : `${item.link}.html`)
        "
        >{{ item.text }}</a
      >
      <strong v-else>{{ item.text }}</strong>
      <DocumentList v-if="item.items" :items="item.items" />
    </li>
  </ul>
</template>
