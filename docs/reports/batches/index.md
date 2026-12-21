<script setup lang="ts">
import type { DefaultTheme } from 'vitepress'
const { theme } = useData()
const reports = computed(() => theme.value.sidebar['/reports/'].find((item: DefaultTheme.SidebarItem) => item.text === '批量验收汇总')?.items ?? [])
</script>

# 批量验收汇总

<DocumentList v-if="reports.length" :items="reports" />
<p v-else>暂无批量验收记录。</p>
