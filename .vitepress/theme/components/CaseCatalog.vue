<script setup lang="ts">
import { data as cases } from '../data/cases.data'

const filterKeys = ['project', 'category', 'tag'] as const
type FilterKey = (typeof filterKeys)[number]
type Query = Record<FilterKey, string[]> & { jiraId: string; page: number }

const props = defineProps<{ mode: 'all' | 'tags' | 'categories' }>()
const pageSize = 10
const query = ref<Query>({
  project: [],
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

const projects = [...new Set(cases.map(({ project }) => project))].sort(
  (left, right) => left.localeCompare(right, 'zh-CN'),
)

const categories = [...count(cases.map(({ category }) => category))]
  .map(([value, total]) => ({ value, label: value, total }))
  .sort((left, right) => left.label.localeCompare(right.label, 'zh-CN'))
const tags = [...count(cases.flatMap(({ tags }) => tags))]
  .map(([value, total]) => ({ value, label: value, total }))
  .sort((left, right) => left.label.localeCompare(right.label, 'zh-CN'))
const choices = computed(() => (props.mode === 'tags' ? tags : categories))
const choiceKey = computed(() => (props.mode === 'tags' ? 'tag' : 'category'))

const matching = computed(() => {
  const jiraId = query.value.jiraId.trim().toUpperCase()
  return cases.filter(
    (item) =>
      (!jiraId || item.jiraId?.includes(jiraId)) &&
      (!query.value.project.length ||
        query.value.project.includes(item.project)) &&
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
    project: [...new Set(params.getAll('project').filter(Boolean))],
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
    <div v-if="mode === 'all'" class="case-filters">
      <ElSelect
        :model-value="query.project"
        :teleported="false"
        filterable
        multiple
        clearable
        collapse-tags
        placeholder="选择项目"
        aria-label="按项目筛选"
        @update:model-value="setFilter('project', $event)"
      >
        <ElOption
          v-for="project in projects"
          :key="project"
          :label="project"
          :value="project"
        />
      </ElSelect>
      <ElSelect
        :model-value="query.category"
        :teleported="false"
        multiple
        clearable
        collapse-tags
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
        placeholder="搜索 Jira 编号"
        aria-label="搜索 Jira 编号"
        @update:model-value="
          updateQuery({ ...query, jiraId: $event, page: 1 }, true)
        "
      />
    </div>
    <div
      v-else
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

    <p class="case-count" aria-live="polite">{{ matching.length }} 条用例</p>
    <ul v-if="pageItems.length" class="case-items">
      <li v-for="item in pageItems" :key="item.id" class="case-item">
        <div class="case-heading">
          <h2>
            <a :href="withBase(item.url)">{{ item.title }}</a>
          </h2>
          <div class="case-references">
            <a class="case-id" :href="withBase(item.url)">{{ item.id }}</a>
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
      class="case-pagination"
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
.case-catalog {
  --el-color-primary: var(--vp-c-brand-1);
  margin: 24px 0;
  scroll-margin-top: calc(var(--vp-nav-height) + 20px);
}

.case-filters {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 180px));
  gap: 8px;

  @media (max-width: 639px) {
    grid-template-columns: repeat(2, minmax(0, 180px));
  }
}

.case-choices {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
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

.case-id {
  color: var(--vp-c-text-2);
  font-family: var(--vp-font-family-mono);
  font-size: 13px;
  text-decoration: none;

  &:hover,
  &:focus-visible {
    text-decoration: underline;
  }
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
  justify-content: center;
  margin: 20px 0 0;
}

.case-pagination :deep(.el-pager) {
  margin: 0;
  padding: 0;
  list-style: none;
}

.case-pagination :deep(.el-pager li + li) {
  margin-top: 0;
}
</style>
