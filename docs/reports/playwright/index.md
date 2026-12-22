---
sidebar: false
---

<script setup lang="ts">
import { data as runs } from '../../../.vitepress/theme/data/playwright-reports.data'

const dateTime = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  dateStyle: 'medium',
  timeStyle: 'medium',
  hour12: false,
})
</script>

# Playwright 测试报告

<p v-if="!runs.length">暂无已导出的回归报告。</p>

<table v-else>
  <thead>
    <tr><th>执行时间（北京时间）</th><th>测试阶段</th><th>站点</th><th>环境</th><th>通过</th><th>失败</th><th>重试后通过</th><th>跳过</th><th>报告</th></tr>
  </thead>
  <tbody>
    <tr v-for="run in runs" :key="run.id">
      <td><time :datetime="run.startedAt">{{ dateTime.format(new Date(run.startedAt)) }}</time></td>
      <td>{{ run.stages.map(stage => stage === 'jira' ? '需求验收' : '稳定回归').join('、') }}</td>
      <td>{{ run.site ?? '—' }}</td>
      <td>{{ run.environment }}</td>
      <td>{{ run.passed }}</td>
      <td>{{ run.failed }}<span v-if="run.errors">（另有 {{ run.errors }} 个运行错误）</span></td>
      <td>{{ run.flaky }}</td>
      <td>{{ run.skipped }}</td>
      <td><a :href="withBase(`/playwright-reports/${run.environment}/${run.id}/index.html`)" target="_blank" rel="noopener">查看完整报告</a></td>
    </tr>
  </tbody>
</table>
