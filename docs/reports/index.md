<script setup lang="ts">
const { theme } = useData()
const reports = computed(() => theme.value.sidebar['/reports/'].slice(1))
</script>

# 验收报告

按项目、业务功能和子功能浏览。打开报告可查看执行环境、验收结果、实际观察和关联用例。

<DocumentList v-if="reports.length" :items="reports" />
<p v-else>暂无验收报告。</p>
