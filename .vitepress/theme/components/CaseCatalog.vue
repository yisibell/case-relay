<script setup lang="ts">
import { platforms } from '#@/shared/case-frontmatter.ts'
import { data } from '#@/theme/data/cases.data.ts'

const filterKeys = ['stage', 'platform', 'category', 'tag'] as const
type FilterKey = (typeof filterKeys)[number]
type Query = Record<FilterKey, string[]> & { jiraId: string; page: number }

const props = defineProps<{
  mode: 'all' | 'tags' | 'categories' | 'archive'
  stage?: 'jira' | 'regression'
}>()
const stageCases = data.cases.filter(
  (item) => !props.stage || item.stage === props.stage,
)
// 在分页前把相同需求或功能的用例排在一起，组内保持原有排序。
function groupByDirectory(items: typeof stageCases) {
  const groups = new Map<string, typeof stageCases>()
  for (const item of items) {
    const key = item.caseKey.split('/').slice(1, -1).join('/')
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(item)
  }
  return groups
}
const cases = props.stage
  ? [...groupByDirectory(stageCases).values()].flat()
  : stageCases
const pageSize = 10
const query = ref<Query>({
  stage: [],
  platform: [],
  category: [],
  tag: [],
  jiraId: '',
  page: 1,
})
const list = ref<HTMLElement>()

function count(values: string[]) {
  const counts = new Map<string, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  return counts
}

const platformCases = computed(() =>
  cases.filter(
    (item) =>
      !query.value.platform.length ||
      item.platforms.some((p) => query.value.platform.includes(p)),
  ),
)
const categories = computed(() =>
  [...count(platformCases.value.map(({ category }) => category))]
    .map(([value, total]) => ({ value, label: value, total }))
    .sort((left, right) => left.label.localeCompare(right.label, 'zh-CN')),
)
const tags = computed(() =>
  [...count(platformCases.value.flatMap(({ tags }) => tags))]
    .map(([value, total]) => ({ value, label: value, total }))
    .sort((left, right) => left.label.localeCompare(right.label, 'zh-CN')),
)
const choices = computed(() =>
  props.mode === 'tags' ? tags.value : categories.value,
)
const choiceKey = computed(() => (props.mode === 'tags' ? 'tag' : 'category'))

const matching = computed(() => {
  if (props.mode === 'archive') return platformCases.value
  const jiraId = query.value.jiraId.trim().toUpperCase()
  return platformCases.value.filter(
    (item) =>
      (!query.value.stage.length || query.value.stage.includes(item.stage)) &&
      (!jiraId ||
        item.jiraId?.includes(jiraId) ||
        (props.stage &&
          [item.title, item.caseKey].some((value) =>
            value.toUpperCase().includes(jiraId),
          ))) &&
      (!query.value.category.length ||
        query.value.category.includes(item.category)) &&
      (!query.value.tag.length ||
        item.tags.some((tag) => query.value.tag.includes(tag))),
  )
})
const currentPage = computed(() =>
  Math.min(
    query.value.page,
    Math.max(1, Math.ceil(matching.value.length / pageSize)),
  ),
)
const pageItems = computed(() => {
  const offset = (currentPage.value - 1) * pageSize
  return matching.value.slice(offset, offset + pageSize)
})

function readQuery() {
  const params = new URLSearchParams(window.location.search)
  const page = Number(params.get('page'))
  query.value = {
    platform: platforms.filter((p) => params.getAll('platform').includes(p)),
    stage: props.stage
      ? []
      : params
          .getAll('stage')
          .filter((s) => s === 'jira' || s === 'regression'),
    category: [...new Set(params.getAll('category').filter(Boolean))],
    tag: [...new Set(params.getAll('tag').filter(Boolean))],
    jiraId: props.mode === 'all' ? (params.get('jiraId') ?? '') : '',
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  }
}

function updateQuery(next: Query, replace = false) {
  const url = new URL(window.location.href)
  for (const key of filterKeys) {
    url.searchParams.delete(key)
    for (const value of next[key]) url.searchParams.append(key, value)
  }
  const jiraId = next.jiraId.trim()
  if (jiraId) url.searchParams.set('jiraId', jiraId)
  else url.searchParams.delete('jiraId')
  if (next.page > 1) url.searchParams.set('page', String(next.page))
  else url.searchParams.delete('page')
  if (url.href !== window.location.href) {
    if (replace) {
      window.history.replaceState(window.history.state, '', url)
    } else {
      window.history.replaceState(
        { ...window.history.state, scrollPosition: window.scrollY },
        '',
      )
      window.history.pushState({}, '', url)
    }
  }
  query.value = next
}

function setFilter(key: FilterKey, values: string[]) {
  updateQuery({ ...query.value, [key]: values, page: 1 })
}

function toggleChoice(value: string) {
  const selected = query.value[choiceKey.value]
  setFilter(
    choiceKey.value,
    selected.includes(value)
      ? selected.filter((item) => item !== value)
      : [...selected, value],
  )
}

function setPage(page: number) {
  updateQuery({ ...query.value, page })
  list.value?.scrollIntoView({ block: 'start' })
}

onMounted(() => {
  readQuery()
  window.addEventListener('popstate', readQuery)
})
onUnmounted(() => window.removeEventListener('popstate', readQuery))
</script>

<template>
  <section ref="list" class="case-catalog vp-raw" aria-label="测试用例列表">
    <div
      class="case-filters"
      :class="{
        'all-stages': mode === 'all' && !stage,
        'stage-filters': stage,
        'platform-only': mode !== 'all',
      }"
    >
      <ElSelect
        v-if="mode === 'all' && !stage"
        :model-value="query.stage"
        :teleported="false"
        multiple
        clearable
        collapse-tags
        collapse-tags-tooltip
        placeholder="测试阶段"
        aria-label="按测试阶段筛选"
        @update:model-value="setFilter('stage', $event)"
      >
        <ElOption label="需求验收" value="jira" />
        <ElOption label="稳定回归" value="regression" />
      </ElSelect>
      <ElSelect
        :model-value="query.platform"
        :teleported="false"
        multiple
        clearable
        collapse-tags
        collapse-tags-tooltip
        placeholder="适用平台"
        aria-label="按适用平台筛选"
        @update:model-value="setFilter('platform', $event)"
      >
        <ElOption
          v-for="p in platforms"
          :key="p"
          :label="p.toUpperCase()"
          :value="p"
        />
      </ElSelect>
      <template v-if="mode === 'all'">
        <ElSelect
          :model-value="query.category"
          :teleported="false"
          multiple
          clearable
          collapse-tags
          collapse-tags-tooltip
          placeholder="选择分类"
          aria-label="按分类筛选"
          @update:model-value="setFilter('category', $event)"
        >
          <ElOption
            v-for="category in categories"
            :key="category.value"
            :label="category.label"
            :value="category.value"
          />
        </ElSelect>
        <ElSelect
          :model-value="query.tag"
          :teleported="false"
          multiple
          clearable
          collapse-tags
          collapse-tags-tooltip
          placeholder="选择标签"
          aria-label="按标签筛选"
          @update:model-value="setFilter('tag', $event)"
        >
          <ElOption
            v-for="tag in tags"
            :key="tag.value"
            :label="tag.label"
            :value="tag.value"
          />
        </ElSelect>
        <ElInput
          :model-value="query.jiraId"
          clearable
          :placeholder="stage ? '搜索标题、用例或 Jira 编号' : '搜索 Jira 编号'"
          :aria-label="stage ? '搜索标题、用例或 Jira 编号' : '搜索 Jira 编号'"
          @update:model-value="
            updateQuery({ ...query, jiraId: $event, page: 1 }, true)
          "
        />
      </template>
      <span v-if="mode === 'archive'" class="archive-count" aria-live="polite">
        共 {{ matching.length }} 条用例
      </span>
    </div>
    <div
      v-if="mode === 'tags' || mode === 'categories'"
      class="case-choices"
      :aria-label="mode === 'tags' ? '用例标签' : '用例分类'"
    >
      <ElButton
        v-for="choice in choices"
        :key="choice.value"
        round
        :type="query[choiceKey].includes(choice.value) ? 'primary' : 'default'"
        :aria-pressed="query[choiceKey].includes(choice.value)"
        @click="toggleChoice(choice.value)"
        >{{ choice.label }} · {{ choice.total }}</ElButton
      >
      <ElButton
        v-if="query[choiceKey].length"
        round
        @click="setFilter(choiceKey, [])"
        >清空筛选</ElButton
      >
    </div>

    <div v-if="stage" class="stage-count">
      <span aria-live="polite">{{ matching.length }} 条用例</span>
      <ElButton
        v-if="
          query.platform.length ||
          query.category.length ||
          query.tag.length ||
          query.jiraId
        "
        link
        type="primary"
        @click="
          updateQuery({
            stage: [],
            platform: [],
            category: [],
            tag: [],
            jiraId: '',
            page: 1,
          })
        "
        >清空筛选</ElButton
      >
      <a :href="withBase('/reports/' + stage + '/')"
        >{{ stage === 'jira' ? '需求验收报告' : '稳定回归报告' }} →</a
      >
    </div>
    <p v-else-if="mode !== 'archive'" class="case-count" aria-live="polite">
      {{ matching.length }} 条用例
    </p>
    <CaseArchive v-if="mode === 'archive'" :items="pageItems" />
    <CaseStageList
      v-else-if="stage && pageItems.length"
      :sections="groupByDirectory(pageItems)"
    />
    <ul v-else-if="pageItems.length" class="case-items">
      <li v-for="item in pageItems" :key="item.caseKey" class="case-item">
        <small>{{ item.stage === 'jira' ? '需求验收' : '稳定回归' }}</small>
        <div class="case-heading">
          <h2>
            <a :href="withBase(item.url)">{{ item.title }}</a>
          </h2>
          <div class="case-references">
            <CaseKeyCopy :case-key="item.caseKey" compact>{{
              item.id
            }}</CaseKeyCopy>
            <CasePlatforms :platforms="item.platforms" />
            <CaseJiraReference
              v-if="item.jiraId"
              :id="item.jiraId"
              :url="item.jiraUrl"
            />
          </div>
        </div>
        <CaseMetadata
          :category="item.category"
          :tags="item.tags"
          :created-at="item.createdAt"
          :last-updated="item.lastUpdated"
        />
        <p v-if="item.summary" class="case-summary">{{ item.summary }}</p>
        <div class="case-actions">
          <a
            class="case-details-link"
            :href="withBase(item.url)"
            :aria-label="`查看用例 ${item.id}`"
            >查看用例</a
          >
        </div>
      </li>
    </ul>
    <ElEmpty v-else description="暂无符合条件的用例" :image-size="64" />
    <ElPagination
      v-if="matching.length > pageSize"
      class="case-pagination vp-raw"
      :current-page="currentPage"
      :page-size="pageSize"
      :total="matching.length"
      :pager-count="5"
      layout="prev, pager, next"
      background
      @update:current-page="setPage"
    />
  </section>
</template>

<style scoped lang="scss">
:global(.case-home .VPDoc:not(.has-sidebar) .container > .content) {
  max-width: 68rem;
}

.case-catalog {
  container-type: inline-size;
  --el-color-primary: var(--vp-c-brand-1);
  margin: 24px 0;
  scroll-margin-top: calc(var(--vp-nav-height) + 20px);
}

.case-filters {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(2, minmax(0, 1fr));

  &.all-stages .el-input {
    grid-column: 1 / -1;
  }

  @container (min-width: 880px) {
    &.all-stages {
      grid-template-columns: 1.1fr 0.8fr 1fr 1.15fr 0.95fr;

      .el-input {
        grid-column: auto;
      }
    }
  }

  @container (min-width: 680px) {
    &.stage-filters {
      grid-template-columns: 0.8fr 1fr 1.1fr minmax(210px, 1.3fr);
    }
  }

  @container (max-width: 399px) {
    grid-template-columns: minmax(0, 1fr);
  }
}

.case-choices {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.case-filters.platform-only {
  grid-template-columns: minmax(0, 180px) auto;
  align-items: center;
  margin-bottom: 14px;
}

.archive-count {
  justify-self: end;
  color: var(--vp-c-text-2);
  font-size: 13px;
  white-space: nowrap;
}

.stage-count {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 16px 0;
  font-size: 13px;
  color: var(--vp-c-text-2);
  a {
    margin-left: auto;
    color: var(--vp-c-brand-1);
    text-decoration: none;
  }
}

.case-filters :deep(.el-select) {
  width: 100%;
}

.case-filters :deep(.el-select-dropdown__list) {
  margin: 0;
  padding: 6px 0;
  list-style: none;
}

.case-filters :deep(.el-select-dropdown__item + .el-select-dropdown__item) {
  margin-top: 0;
}

.case-choices :deep(.el-button + .el-button) {
  margin-left: 0;
}

.case-count {
  color: var(--vp-c-text-2);
  font-size: 13px;
  margin: 12px 0;
}

.case-items {
  margin: 0;
  padding: 0;
  list-style: none;
}

.case-item {
  padding: 22px 0;
  border-bottom: 1px solid var(--vp-c-divider);

  &:first-child {
    border-top: 1px solid var(--vp-c-divider);
  }
}

.case-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 12px;
  margin-bottom: 10px;

  h2 {
    margin: 0;
    padding: 0;
    border: 0;
    font-size: clamp(19px, 3vw, 24px);
    font-weight: 600;
    line-height: 1.5;

    a {
      color: var(--vp-c-brand-1);
      text-decoration: none;

      &:hover {
        color: var(--vp-c-brand-2);
        text-decoration: underline;
      }
    }
  }
}

.case-references {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 10px;
}

.case-summary {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  margin: 14px 0 0;
  color: var(--vp-c-text-1);
  line-height: 1.7;
}

.case-actions {
  display: flex;
  justify-content: center;
  margin-top: 16px;
}

.case-actions .case-details-link {
  display: inline-block;
  padding: 4px 15px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  font-size: 14px;
  text-decoration: none;
}

.case-actions .case-details-link:is(:hover, :focus-visible) {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.case-pagination {
  margin: 20px 0 0;
}
</style>
