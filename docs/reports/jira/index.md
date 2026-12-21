<script setup lang="ts">
import type { DefaultTheme } from 'vitepress'
const { theme } = useData()
const reports = computed(() => theme.value.sidebar['/reports/'].find((item: DefaultTheme.SidebarItem) => item.link === '/reports/jira/')?.items ?? [])
</script>

# 需求验收报告

<DocumentList v-if="reports.length" :items="reports" />
<p v-else>暂无报告。</p>
