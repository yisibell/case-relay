<script setup lang="ts">
const { theme } = useData()
</script>

# 验收报告

按业务功能和子功能浏览。打开报告可查看执行环境、验收结果、实际观察和关联用例。

<DocumentList :items="theme.sidebar['/reports/'].slice(1)" />
