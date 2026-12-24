<script setup lang="ts">
import { readReport } from '#@/shared/report-detail.ts'
import { formatTime } from '#@/shared/report-execution-time.ts'

const { frontmatter, page } = useData()
const report = computed(() =>
  readReport(
    frontmatter.value,
    page.value.relativePath.split('/').slice(3).join('/'),
  ),
)
const preview = ref('')
function showImage(event: MouseEvent) {
  const img = event.target
  if (
    img instanceof HTMLImageElement &&
    img.closest('.VPDoc main .vp-doc') &&
    !img.closest('a,button')
  )
    preview.value = img.src
}
const section = computed(() =>
  report.value.stage === 'jira'
    ? '需求验收'
    : report.value.stage === 'regression'
      ? '稳定回归'
      : '批量验收汇总',
)
function tone(status?: string) {
  return status === 'PASS'
    ? 'success'
    : status === 'FAIL'
      ? 'danger'
      : 'warning'
}
const images = computed(() => {
  const dir = page.value.relativePath.slice(
    0,
    page.value.relativePath.lastIndexOf('/') + 1,
  )
  return report.value.steps.flatMap((step, index) =>
    step.screenshot
      ? [
          {
            index,
            action: step.action,
            url: withBase('/' + dir + step.screenshot.slice(2)),
          },
        ]
      : [],
  )
})
const compact = ref(false)
let media: MediaQueryList
function resize() {
  compact.value = media.matches
}
onMounted(() => {
  media = window.matchMedia('(max-width: 640px)')
  document.addEventListener('click', showImage)
  resize()
  media.addEventListener('change', resize)
})
onUnmounted(() => {
  document.removeEventListener('click', showImage)
  media?.removeEventListener('change', resize)
})
</script>

<template>
  <div class="report-detail vp-raw">
    <ElBreadcrumb separator="/" aria-label="报告导航">
      <ElBreadcrumbItem
        ><a :href="withBase('/reports/')">报告目录</a></ElBreadcrumbItem
      >
      <ElBreadcrumbItem
        ><a :href="withBase('/reports/' + report.stage + '/')">{{
          section
        }}</a></ElBreadcrumbItem
      >
      <ElBreadcrumbItem>{{ report.id ?? '批次详情' }}</ElBreadcrumbItem>
    </ElBreadcrumb>
    <div class="title-line">
      <h1 id="overview">{{ report.title }}</h1>
      <ElTag v-if="report.status" size="large" :type="tone(report.status)">{{
        report.status
      }}</ElTag>
    </div>
    <ElAlert
      v-if="report.status === 'FAIL' || report.status === 'BLOCKED'"
      :title="report.status === 'FAIL' ? '执行失败' : '执行受阻'"
      :type="report.status === 'FAIL' ? 'error' : 'warning'"
      :description="report.failure"
      show-icon
      :closable="false"
    />
    <ElDescriptions :column="compact ? 1 : 2" border>
      <ElDescriptionsItem v-if="report.id" label="测试阶段">{{
        section
      }}</ElDescriptionsItem>
      <ElDescriptionsItem v-if="report.platform" label="执行平台"
        ><CasePlatforms :platforms="[report.platform]"
      /></ElDescriptionsItem>
      <ElDescriptionsItem label="测试环境">{{
        report.environment ?? '—'
      }}</ElDescriptionsItem>
      <ElDescriptionsItem v-if="report.site" label="测试站点">{{
        report.site
      }}</ElDescriptionsItem>
      <ElDescriptionsItem v-if="report.tool" label="执行工具">{{
        report.tool
      }}</ElDescriptionsItem>
      <ElDescriptionsItem
        v-if="report.testLocation"
        label="脚本位置"
        :span="2"
        >{{ report.testLocation }}</ElDescriptionsItem
      >
      <ElDescriptionsItem v-if="report.attempts" label="执行次数">{{
        report.attempts
      }}</ElDescriptionsItem>
      <ElDescriptionsItem
        v-if="report.duration"
        :label="report.attempts ? '最后一次耗时' : '执行耗时'"
        >{{ report.duration }}</ElDescriptionsItem
      >
      <ElDescriptionsItem v-if="report.executedAt" label="执行时间" :span="2"
        >{{ formatTime(report.executedAt)
        }}<span
          v-if="formatTime(report.executedAt) !== report.executedAt"
          class="timezone"
          >北京时间</span
        ></ElDescriptionsItem
      >
      <ElDescriptionsItem v-if="report.progress" label="执行进度" :span="2">{{
        report.progress
      }}</ElDescriptionsItem>
      <ElDescriptionsItem v-if="report.summary" label="结果汇总" :span="2">{{
        report.summary
      }}</ElDescriptionsItem>
      <ElDescriptionsItem
        v-if="report.actualResult"
        label="实际结果"
        :span="2"
        >{{ report.actualResult }}</ElDescriptionsItem
      >
      <ElDescriptionsItem v-if="report.evidence" label="证据" :span="2">{{
        report.evidence
      }}</ElDescriptionsItem>
    </ElDescriptions>
    <ElImageViewer
      v-if="preview"
      :url-list="[preview]"
      teleported
      @close="preview = ''"
    />
    <section v-if="report.steps.length" class="steps">
      <h2>执行明细</h2>
      <template v-if="compact">
        <ElDescriptions
          v-for="(step, index) in report.steps"
          :key="index"
          :column="1"
          border
        >
          <ElDescriptionsItem :label="'步骤 ' + (index + 1)"
            ><ElTag :type="tone(step.status)" size="small">{{
              step.status
            }}</ElTag></ElDescriptionsItem
          >
          <ElDescriptionsItem label="操作">{{
            step.action
          }}</ElDescriptionsItem>
          <ElDescriptionsItem label="预期结果">{{
            step.expected
          }}</ElDescriptionsItem>
          <ElDescriptionsItem label="实际结果">{{
            step.actual
          }}</ElDescriptionsItem>
        </ElDescriptions>
      </template>
      <ElTable v-else :data="report.steps" border>
        <ElTableColumn type="index" label="#" width="44" />
        <ElTableColumn prop="action" label="操作步骤" />
        <ElTableColumn prop="expected" label="预期结果" />
        <ElTableColumn prop="actual" label="实际结果" />
        <ElTableColumn label="状态" width="110" align="center">
          <template #default="{ row }"
            ><ElTag :type="tone(row.status)" size="small">{{
              row.status
            }}</ElTag></template
          >
        </ElTableColumn>
      </ElTable>
    </section>
    <section v-if="images.length">
      <h2>执行证据</h2>
      <div class="screenshots">
        <figure v-for="(image, i) in images" :key="image.index">
          <ElImage
            :src="image.url"
            :alt="image.action"
            :preview-src-list="images.map((img) => img.url)"
            :initial-index="i"
            fit="contain"
            preview-teleported
          />
          <figcaption>
            第 {{ image.index + 1 }} 步 · {{ image.action }}
          </figcaption>
        </figure>
      </div>
    </section>
    <div v-if="report.caseKey || report.actions.length" class="actions">
      <ElButton
        v-if="report.caseKey"
        tag="a"
        :href="withBase('/cases/' + report.caseKey + '.html')"
        >查看关联用例</ElButton
      >
      <ElButton
        v-for="action in report.actions"
        :key="action.url"
        type="primary"
        tag="a"
        :href="withBase(action.url)"
        target="_blank"
        rel="noopener"
        >{{ action.label }}</ElButton
      >
    </div>
  </div>
</template>

<style scoped lang="scss">
.report-detail {
  margin: 0 0 28px;
  h2 {
    margin: 28px 0 14px;
    font-size: 20px;
    font-weight: 600;
    line-height: 1.5;
    border: 0;
    padding: 0;
  }
  .steps :deep(.cell) {
    word-break: normal;
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }
  .steps .el-descriptions + .el-descriptions {
    margin-top: 14px;
  }
  .screenshots {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
    gap: 16px;
    figure {
      margin: 0;
    }
    .el-image {
      display: block;
      width: 100%;
      height: 160px;
      background: var(--vp-c-bg-soft);
      border: 1px solid var(--vp-c-divider);
      border-radius: 8px;
    }
    figcaption {
      margin-top: 6px;
      font-size: 13px;
      color: var(--vp-c-text-2);
      overflow-wrap: anywhere;
    }
  }
  .el-breadcrumb {
    display: flex;
    flex-wrap: wrap;
    row-gap: 8px;
    line-height: 1.5;
  }
  .el-breadcrumb a {
    color: var(--vp-c-text-2);
    font-weight: 400;
    text-decoration: none;
  }
  .el-breadcrumb a:hover {
    color: var(--vp-c-brand-1);
  }
  .el-alert {
    margin-bottom: 20px;
  }
  :deep(.el-descriptions__table) {
    display: table;
    width: 100%;
    margin: 0;
  }
  :deep(.el-descriptions__label) {
    width: 120px;
    white-space: nowrap;
  }
  :deep(.el-descriptions__content) {
    overflow-wrap: anywhere;
  }
  :deep(.el-descriptions__cell) {
    padding: 12px 16px;
  }
}
.title-line,
.actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
.title-line {
  justify-content: space-between;
  margin: 22px 0;
  h1 {
    font-size: 32px;
    line-height: 1.25;
    letter-spacing: -0.02em;
    font-weight: 600;
    margin: 0;
    overflow-wrap: anywhere;
  }
  .el-tag {
    font: 600 14px var(--vp-font-family-mono);
  }
}
.timezone {
  margin-left: 8px;
  color: var(--vp-c-text-2);
  font-size: 12px;
}
.actions {
  margin-top: 24px;
  a.el-button {
    margin: 0;
    text-decoration: none;
    color: var(--el-button-text-color);
  }
  a.el-button--primary {
    background: var(--vp-button-brand-bg);
    border-color: transparent;
    color: var(--vp-button-brand-text);
    &:hover {
      background: var(--vp-button-brand-hover-bg);
    }
  }
}
@media (max-width: 640px) {
  .report-detail :deep(.el-descriptions__cell) {
    padding: 10px;
  }
  .report-detail :deep(.el-descriptions__label) {
    width: 100px;
  }
  .title-line h1 {
    font-size: 24px;
    line-height: 1.4;
  }
  .actions .el-button {
    flex: 1 1 auto;
  }
}
</style>

<style lang="scss">
.report-detail + main .vp-doc img:not(a img) {
  cursor: zoom-in;
  border-radius: 8px;
}
</style>
