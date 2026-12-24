<script setup lang="ts">
import { formatTime } from '#@/shared/report-execution-time.ts'
import { data as reports } from '#@/theme/data/case-reports.data.ts'
import labels from '#@@/docs/cases/regression/_sidebar.json'
import { data as runs } from '#@/theme/data/playwright-reports.data.ts'

const props = defineProps<{
  section?: 'jira' | 'regression' | 'batches' | 'playwright'
}>()
const { theme } = useData()
const query = ref('')
const sections = [
  ['jira', '需求验收'],
  ['regression', '稳定回归'],
  ['batches', '批量验收汇总'],
  ['playwright', 'Playwright'],
]
type Row = {
  label: string
  url: string
  title: string
  detail?: string
  status?: string
  executedAt?: string
}
const names: Record<string, string> = labels
function collect(section: string): Row[] {
  return reports
    .filter((item) => item.stage === section)
    .map(({ title, url, caseKey, status, tool, executedAt }) => {
      const [, group, sub] = caseKey?.split('/') ?? []
      const label =
        section === 'regression'
          ? [names[group] ?? group, names[group + '/' + sub] ?? sub].join(' / ')
          : (group ?? '')
      return {
        title,
        url,
        status,
        executedAt,
        label,
        detail: [caseKey?.split('/').at(-1), tool].filter(Boolean).join(' · '),
      }
    })
}
const playback: Row[] = runs.map((run) => ({
  label: '',
  url: '/playwright-reports/' + run.environment + '/' + run.id + '/index.html',
  title: [
    run.site,
    ...run.stages.map((stage) => (stage === 'jira' ? '需求验收' : '稳定回归')),
  ]
    .filter(Boolean)
    .join(' · '),
  detail: [
    '通过 ' + run.passed,
    '失败 ' + run.failed,
    '重试后通过 ' + run.flaky,
    '跳过 ' + run.skipped,
    run.errors ? '运行错误 ' + run.errors : '',
  ]
    .filter(Boolean)
    .join(' · '),
  executedAt: run.startedAt,
}))
const catalog = computed(() =>
  sections.map(([key, title]) => {
    const link = '/reports/' + key + '/'
    const rows = key === 'playwright' ? playback : collect(key)
    return { key, title, link, rows }
  }),
)
const current = computed(() =>
  catalog.value.find((item) => item.key === props.section),
)
const matching = computed(() => {
  const term = query.value.trim().toLowerCase()
  return (current.value?.rows ?? []).filter(
    (row) =>
      !term ||
      [row.label, row.title, row.detail, row.status, row.executedAt]
        .join(' ')
        .toLowerCase()
        .includes(term),
  )
})
const pageSize = 10
const page = ref(1)
const currentPage = computed(() =>
  Math.min(
    page.value,
    Math.max(1, Math.ceil(matching.value.length / pageSize)),
  ),
)
const visible = computed(() => {
  const offset = (currentPage.value - 1) * pageSize
  const groups = new Map<string, Row[]>()
  for (const row of matching.value.slice(offset, offset + pageSize)) {
    const rows = groups.get(row.label) ?? []
    rows.push(row)
    groups.set(row.label, rows)
  }
  return groups
})
function readQuery() {
  const params = new URLSearchParams(window.location.search)
  query.value = params.get('q') ?? ''
  const n = Number(params.get('page'))
  page.value = Number.isSafeInteger(n) && n > 0 ? n : 1
}
function update(pageNumber: number, search?: string) {
  const url = new URL(window.location.href)
  if (search !== undefined) query.value = search
  page.value = pageNumber
  if (query.value) url.searchParams.set('q', query.value)
  else url.searchParams.delete('q')
  if (pageNumber > 1) url.searchParams.set('page', String(pageNumber))
  else url.searchParams.delete('page')
  if (search !== undefined)
    window.history.replaceState(window.history.state, '', url)
  else if (window.location.href !== url.href) {
    window.history.pushState({}, '', url)
    window.scrollTo(0, 0)
  }
}
onMounted(() => {
  readQuery()
  window.addEventListener('popstate', readQuery)
})
onUnmounted(() => window.removeEventListener('popstate', readQuery))
</script>

<template>
  <div class="vp-raw report-list">
    <div class="toolbar">
      <div class="context">
        <a v-if="current" :href="withBase('/reports/')">报告目录</a>
        <ElTag type="info" size="small">{{ theme.reportEnvironment }}</ElTag>
        <span v-if="current"
          >{{ matching.length }}
          {{ section === 'playwright' ? '次运行' : '份报告' }}</span
        >
      </div>
      <ElInput
        v-if="current?.rows.length"
        class="search"
        clearable
        :model-value="query"
        @update:model-value="update(1, $event)"
        aria-label="搜索报告"
        :placeholder="
          section === 'batches'
            ? '搜索批次编号'
            : section === 'playwright'
              ? '搜索站点、阶段或日期'
              : '搜索标题、编号或状态'
        "
      />
    </div>
    <ElCard v-if="!current" class="panel" shadow="never">
      <a
        v-for="item in catalog"
        :key="item.key"
        class="row"
        :href="withBase(item.link)"
      >
        <strong>{{ item.title }}</strong>
        <span class="meta"
          >{{ item.rows.length }}
          {{ item.key === 'playwright' ? '次运行' : '份报告' }}</span
        >
      </a>
    </ElCard>
    <template v-else-if="visible.size">
      <ElCard
        v-for="[label, rows] in visible"
        :key="label"
        class="panel"
        shadow="never"
      >
        <template v-if="label" #header>
          <div class="heading">
            <strong>{{ label }}</strong>
            <span>{{ rows.length }} 份</span>
          </div>
        </template>
        <a
          v-for="row in rows"
          :key="row.url"
          class="row"
          :href="withBase(row.url)"
          :target="section === 'playwright' ? '_blank' : undefined"
          rel="noopener"
        >
          <span class="name">
            <strong>{{ row.title }}</strong>
            <span v-if="row.detail" class="meta">{{ row.detail }}</span>
          </span>
          <ElTag
            v-if="row.status"
            size="small"
            :type="
              row.status === 'PASS'
                ? 'success'
                : row.status === 'FAIL'
                  ? 'danger'
                  : 'warning'
            "
            >{{ row.status }}</ElTag
          >
          <time class="meta" title="北京时间">{{
            formatTime(row.executedAt)
          }}</time>
        </a>
      </ElCard>
      <ElPagination
        v-if="matching.length > pageSize"
        background
        layout="prev, pager, next"
        :pager-count="5"
        :total="matching.length"
        :page-size="pageSize"
        :current-page="currentPage"
        @update:current-page="update($event)"
      />
    </template>
    <ElEmpty
      v-else
      :image-size="64"
      :description="current.rows.length ? '没有匹配的报告' : '当前环境暂无报告'"
    />
  </div>
</template>

<style scoped lang="scss">
.report-list {
  margin-top: 22px;
  font-size: 14px;
  color: var(--vp-c-text-1);
}
.toolbar,
.context,
.row,
.heading {
  display: flex;
  align-items: center;
  gap: 12px;
}
.toolbar,
.heading {
  justify-content: space-between;
}
.toolbar {
  flex-wrap: wrap;
  margin-bottom: 22px;
}
.context,
.meta,
.heading span {
  color: var(--vp-c-text-2);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}
.context a {
  color: var(--vp-c-brand-1);
}
.search {
  width: 230px;
}
.row:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: -2px;
}
.panel {
  margin-bottom: 20px;
  --el-card-padding: 0;
  --el-card-bg-color: var(--vp-c-bg);
  --el-card-border-color: var(--vp-c-divider);
  :deep(.el-card__header) {
    padding: 0;
  }
  border-radius: 10px;
  overflow: hidden;
}
.heading {
  padding: 10px 18px;
  background: var(--vp-c-bg-soft);
}
.row {
  text-decoration: none;
  padding: 15px 18px;
  color: inherit;
  transition:
    background-color 0.15s,
    color 0.15s;
}
.row:not(:first-child) {
  border-top: 1px solid var(--vp-c-divider);
}
.row:hover {
  background: var(--vp-c-default-soft);
  color: var(--vp-c-brand-1);
}
.row::after {
  content: '';
  width: 7px;
  height: 7px;
  border-top: 1.5px solid var(--vp-c-text-3);
  border-right: 1.5px solid var(--vp-c-text-3);
  transform: rotate(45deg);
  flex-shrink: 0;
}
.row > :first-child {
  margin-right: auto;
  overflow-wrap: anywhere;
}
.name {
  display: grid;
  gap: 3px;
}
time {
  white-space: nowrap;
}
@media (max-width: 640px) {
  .search {
    width: 100%;
  }
  .row,
  .heading {
    padding: 12px;
  }
  .row:has(.name) {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 5px;
    &::after {
      display: none;
    }
    time {
      grid-column: 1 / -1;
    }
  }
}
</style>
