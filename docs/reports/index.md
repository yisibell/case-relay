<script setup lang="ts">
const { theme } = useData()
const reports = computed(() => theme.value.sidebar['/reports/'].slice(1))
</script>

# 测试报告

[批量验收汇总](./batches/index.md) · [需求验收](./jira/index.md) · [稳定回归](./regression/index.md) · [Playwright](./playwright/index.md)

当前环境为 <code>{{ theme.reportEnvironment }}</code>。按测试阶段浏览验收结果、实际观察和关联用例。

<DocumentList v-if="reports.length" :items="reports" />
<p v-else>暂无验收报告。</p>
