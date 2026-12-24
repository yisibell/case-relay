<script setup lang="ts">
import { data } from '#@/theme/data/cases.data.ts'
import { data as reports } from '#@/theme/data/case-reports.data.ts'
import { formatTime } from '#@/shared/report-execution-time.ts'
import labels from '#@@/docs/cases/regression/_sidebar.json'

defineProps<{ footer?: boolean }>()
const { page, frontmatter } = useData()
const key = computed(() => page.value.relativePath.slice('cases/'.length, -3))
const item = computed(() => data.cases.find((c) => c.caseKey === key.value))
const linked = computed(() =>
  data.cases.filter(
    (c) =>
      item.value?.relatedCases.includes(c.caseKey) ||
      c.relatedCases.includes(key.value),
  ),
)
const history = computed(() =>
  reports.filter((report) => report.caseKey === key.value),
)
const names: Record<string, string> = labels
const feature = computed(() => {
  const [, category, sub] = key.value.split('/')
  return [names[category] ?? category, names[category + '/' + sub] ?? sub].join(
    ' / ',
  )
})
</script>

<template>
  <article v-if="item" class="case-detail vp-doc">
    <header v-if="!footer" class="vp-raw">
      <ElBreadcrumb separator="/" aria-label="用例导航">
        <ElBreadcrumbItem
          ><a :href="withBase('/cases/')">全部用例</a></ElBreadcrumbItem
        >
        <ElBreadcrumbItem
          ><a :href="withBase('/cases/' + item.stage + '/')">{{
            item.stage === 'jira' ? '需求验收' : '稳定回归'
          }}</a></ElBreadcrumbItem
        >
        <ElBreadcrumbItem
          ><CaseKeyCopy :case-key="item.caseKey" compact>{{
            item.id
          }}</CaseKeyCopy></ElBreadcrumbItem
        >
      </ElBreadcrumb>
      <div class="title-line">
        <h1 id="overview">{{ item.title }}</h1>
        <ElButton
          v-if="history.length"
          tag="a"
          :href="withBase(history[0].url)"
          type="primary"
          plain
          >查看最新报告</ElButton
        >
      </div>
      <ElDescriptions :column="1" border>
        <ElDescriptionsItem label="适用平台"
          ><CasePlatforms :platforms="item.platforms"
        /></ElDescriptionsItem>
        <ElDescriptionsItem
          v-if="item.stage === 'regression'"
          label="业务功能"
          >{{ feature }}</ElDescriptionsItem
        >
        <ElDescriptionsItem v-if="item.jiraId" label="Jira 需求"
          ><CaseJiraReference :id="item.jiraId" :url="item.jiraUrl" />{{
            frontmatter.jiraNote
          }}</ElDescriptionsItem
        >
        <ElDescriptionsItem label="分类">
          <div class="chips">
            <a
              :href="
                withBase(
                  '/categories/?category=' + encodeURIComponent(item.category),
                )
              "
              >{{ item.category }}</a
            >
          </div>
        </ElDescriptionsItem>
        <ElDescriptionsItem v-if="item.tags.length" label="标签">
          <div class="chips">
            <a
              v-for="tag in item.tags"
              :key="tag"
              :href="withBase('/tags/?tag=' + encodeURIComponent(tag))"
              ><ElTag size="small">{{ tag }}</ElTag></a
            >
          </div>
        </ElDescriptionsItem>
        <ElDescriptionsItem
          v-if="frontmatter.environments?.length"
          label="适用环境"
        >
          <div class="chips">
            <ElTag
              v-for="env in frontmatter.environments"
              :key="env"
              type="info"
              size="small"
              >{{ env }}</ElTag
            >
          </div>
        </ElDescriptionsItem>
        <ElDescriptionsItem v-if="item.createdAt" label="创建时间"
          ><time :datetime="item.createdAt">{{
            item.createdAt
          }}</time></ElDescriptionsItem
        >
      </ElDescriptions>
    </header>
    <template v-else>
      <section v-if="linked.length">
        <h2 id="linked-cases">关联用例</h2>
        <ElCard shadow="never" class="links vp-raw">
          <a
            v-for="other in linked"
            :key="other.caseKey"
            :href="withBase(other.url)"
          >
            <span
              >{{ other.title }}<small>{{ other.caseKey }}</small></span
            >
          </a>
        </ElCard>
      </section>
      <section aria-labelledby="case-reports">
        <h2 id="case-reports">关联测试报告</h2>
        <ElCard v-if="history.length" shadow="never" class="links vp-raw">
          <a
            v-for="report in history"
            :key="report.url"
            :href="withBase(report.url)"
          >
            <ElTag
              v-if="report.status"
              size="small"
              :type="
                report.status === 'PASS'
                  ? 'success'
                  : report.status === 'FAIL'
                    ? 'danger'
                    : 'warning'
              "
              >{{ report.status }}</ElTag
            >
            <span>{{ report.environment }}</span>
            <time title="北京时间">{{ formatTime(report.executedAt) }}</time>
          </a>
        </ElCard>
        <ElEmpty v-else description="当前环境暂无测试报告" :image-size="58" />
      </section>
    </template>
  </article>
</template>

<style scoped lang="scss">
.case-detail {
  .el-breadcrumb,
  .title-line,
  .chips,
  .links a {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .el-breadcrumb {
    gap: 0;
    line-height: 1.6;
    a {
      font-weight: 400;
      color: var(--vp-c-text-2);
      text-decoration: none;
    }
    a:hover {
      color: var(--vp-c-brand-1);
    }
  }
  .title-line {
    justify-content: space-between;
    margin: 22px 0;
    gap: 12px;
  }
  h1 {
    margin: 0;
    overflow-wrap: anywhere;
  }
  a.el-button,
  .chips a {
    text-decoration: none;
  }
  a.el-button {
    color: var(--el-button-text-color);
  }
  a.el-button:hover {
    color: var(--el-button-hover-text-color);
  }
  :deep(.el-descriptions__table) {
    display: table;
    width: 100%;
    margin: 0;
  }
  :deep(.el-descriptions__label) {
    width: 112px;
    white-space: nowrap;
  }
  :deep(.el-descriptions__content) {
    overflow-wrap: anywhere;
  }
  header {
    margin-bottom: 24px;
  }
  h2 {
    font-size: 20px;
    line-height: 1.5;
    border: none;
    margin: 30px 0 14px;
    padding: 0;
  }
  .links {
    --el-card-padding: 0;
    --el-card-bg-color: var(--vp-c-bg);
    --el-card-border-color: var(--vp-c-divider);
    border-radius: 10px;
  }
  .links a {
    color: var(--vp-c-text-1);
    text-decoration: none;
    overflow-wrap: anywhere;
    padding: 14px 18px;
    & + a {
      border-top: 1px solid var(--vp-c-divider);
    }
    &:hover {
      background: var(--vp-c-bg-soft);
      color: var(--vp-c-brand-1);
    }
    &::after {
      content: '›';
      font-size: 20px;
      color: var(--vp-c-text-3);
      margin-left: auto;
    }
    small,
    time {
      font-size: 13px;
      color: var(--vp-c-text-2);
    }
    small {
      display: block;
      margin-top: 3px;
    }
  }
  @media (max-width: 640px) {
    h1 {
      font-size: 24px;
      line-height: 1.4;
    }
    :deep(.el-descriptions__label) {
      width: 92px;
    }
    .links a {
      padding: 12px;
    }
    .links time {
      width: 100%;
    }
    .links a::after {
      display: none;
    }
  }
}
</style>

<style lang="scss">
.case-detail + main .vp-doc h2 {
  margin: 28px 0 12px;
  border: 0;
  padding: 0;
  font-size: 20px;
}
</style>
