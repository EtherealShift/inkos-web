<script setup lang="ts">
import { BookOpen, RefreshCw, X } from '@lucide/vue'
import { NButton, NEmpty, NPagination, NSelect, NTag } from 'naive-ui'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ArticleCard from '@/components/ArticleCard.vue'
import ErrorState from '@/components/ErrorState.vue'
import PaperSuimoArt from '@/components/PaperSuimoArt.vue'
import LoadingState from '@/components/LoadingState.vue'
import { useContent } from '@/composables/useContent'
import { formatDate, splitYearMonth } from '@/lib/format'
import { flattenCategories } from '@/lib/workspace'
import type { ArticleListItem } from '@/types'

const route = useRoute()
const router = useRouter()
const { articles, categories, tags, loading, error, usingFallback, loadArticles, loadTaxonomy } = useContent()
const value = (key: string) => typeof route.query[key] === 'string' ? route.query[key] as string : ''
const keyword = ref(value('keyword'))
const activeCategory = computed(() => value('categoryId'))
const activeTag = computed(() => value('tagId'))
const orderBy = computed(() => value('orderBy') === 'viewCount' ? 'viewCount' : 'publishedAt')
const page = computed(() => /^\d+$/.test(value('pageNum')) ? Math.max(1, Math.min(100000, Number(value('pageNum')))) : 1)
const query = computed(() => ({ keyword: value('keyword').trim(), categoryId: activeCategory.value || undefined, tagId: activeTag.value || undefined, orderBy: orderBy.value, pageNum: page.value }))
const records = computed(() => articles.value?.records || [])
const pages = computed(() => articles.value?.pages || 0)
const total = computed(() => articles.value?.total || 0)
const filtered = computed(() => !!(value('keyword') || activeCategory.value || activeTag.value))
const flatCategories = computed(() => {
  const flatten = (items: typeof categories.value): typeof categories.value => items.flatMap(item => [item, ...flatten(item.children || [])])
  return flatten(categories.value)
})
const categoryName = computed(() => flatCategories.value.find(item => String(item.id) === activeCategory.value)?.name || '')
const tagName = computed(() => tags.value.find(item => String(item.id) === activeTag.value)?.name || '')

const orderOptions = ref([
  { label: '最新发布', value: 'publishedAt' },
  { label: '最多阅读', value: 'viewCount' },
])

interface TimelineGroup { key: string; label: string; month: string; items: ArticleListItem[] }
const timeline = computed<TimelineGroup[]>(() => {
  const groups: TimelineGroup[] = []
  for (const item of records.value) {
    const { year, month, label } = splitYearMonth(item.publishedAt)
    const key = `${year}-${month}`
    let group = groups.find(entry => entry.key === key)
    if (!group) { group = { key, label, month: `${year} / ${month}`, items: [] }; groups.push(group) }
    group.items.push(item)
  }
  return groups
})
const selectedOrder = computed(() => orderBy.value)
const selectedCategory = computed(() => activeCategory.value || 'all')
const selectedTag = computed(() => activeTag.value || 'all')
const categoryOptions = computed(() => [{ label: '全部分类', value: 'all' }, ...flattenCategories(categories.value).map(item => ({ label: item.label.trim(), value: String(item.id) }))])
const tagOptions = computed(() => [{ label: '全部标签', value: 'all' }, ...tags.value.map(item => ({ label: `#${item.name}`, value: String(item.id) }))])

const fetchArticles = () => loadArticles(query.value)
const navigate = (changes: Record<string, string | number | undefined>) => router.push({ query: { ...route.query, pageNum: undefined, ...changes } })
const search = () => {
  const next = keyword.value.trim()
  if (next === value('keyword') && page.value === 1) return fetchArticles()
  return navigate({ keyword: next || undefined })
}
const clearFilters = () => { keyword.value = ''; return router.push({ query: orderBy.value === 'viewCount' ? { orderBy: 'viewCount' } : {} }) }
const goPage = (next: number) => navigate({ pageNum: next > 1 ? next : undefined })
watch(() => route.query, () => { keyword.value = value('keyword'); fetchArticles() }, { immediate: true })
onMounted(loadTaxonomy)
</script>

<template>
  <div class="page-width archive-page page-enter">
    <header class="page-header page-header--suimo">
      <PaperSuimoArt class="paper-suimo paper-suimo--header"></PaperSuimoArt>
      <div>
        <p class="page-header__eyebrow">01 — ARCHIVE</p>
        <h1>文章<em>档案</em></h1>
        <span class="page-header__caption">把想读的，留在眼前。</span>
      </div>
      <span class="title-slip" aria-hidden="true">文章档案</span>
      <p class="page-header__desc">所有公开文章都从这里进入。搜索、筛选，然后给自己一段不被打断的时间。</p>
    </header>

    <section class="archive-controls" aria-label="文章筛选">
      <form class="archive-toolbar" role="search" @submit.prevent="search">
        <n-input v-model:value="keyword" size="large" clearable placeholder="搜索标题或摘要" aria-label="关键词搜索" maxlength="200" class="archive-toolbar__input" @keyup.enter="search" />
        <n-button type="primary" size="large" attr-type="submit">搜索</n-button>
        <n-select v-model:value="selectedOrder" :options="orderOptions" size="large" aria-label="排序方式" style="width: 150px" @update:value="(v: string) => navigate({ orderBy: v })" />
      </form>
      <div class="filter-group">
        <span>分类</span>
        <div class="filter-line">
          <button type="button" :class="['filter-chip', { active: !activeCategory }]" :aria-pressed="!activeCategory" @click="navigate({ categoryId: undefined })">全部分类</button>
          <button v-for="category in flatCategories" :key="category.id" type="button" :class="['filter-chip', { active: activeCategory === String(category.id) }]" :aria-pressed="activeCategory === String(category.id)" @click="navigate({ categoryId: String(category.id) })">{{ category.name }}</button>
        </div>
      </div>
      <div v-if="tags.length" class="filter-group">
        <span>标签</span>
        <div class="filter-line">
          <button type="button" :class="['filter-chip filter-chip--tag', { active: !activeTag }]" :aria-pressed="!activeTag" @click="navigate({ tagId: undefined })">全部标签</button>
          <button v-for="tag in tags" :key="tag.id" type="button" :class="['filter-chip filter-chip--tag', { active: activeTag === String(tag.id) }]" :aria-pressed="activeTag === String(tag.id)" @click="navigate({ tagId: activeTag === String(tag.id) ? undefined : String(tag.id) })">#{{ tag.name }}</button>
        </div>
      </div>
      <div v-if="activeCategory || activeTag" class="archive-active-filters">
        <n-tag v-if="activeCategory" closable :bordered="false" type="primary" @close="navigate({ categoryId: undefined })">分类：{{ categoryName || activeCategory }}</n-tag>
        <n-tag v-if="activeTag" closable :bordered="false" type="primary" @close="navigate({ tagId: undefined })">标签：#{{ tagName || activeTag }}</n-tag>
        <n-button quaternary size="small" @click="clearFilters"><template #icon><X :size="14" /></template>清除筛选</n-button>
      </div>
    </section>

    <div class="archive-summary" aria-live="polite">
      <span>{{ loading ? '正在查找文章…' : `找到 ${total} 篇文章` }}</span>
      <span v-if="activeCategory || activeTag || value('keyword')" class="archive-summary__hint">当前为筛选结果</span>
    </div>
    <div v-if="usingFallback && !loading" class="service-notice" role="status">
      <span>内容服务暂不可用，以下为示例文章。</span>
      <n-button size="small" quaternary @click="fetchArticles"><template #icon><RefreshCw :size="14" /></template>重新连接</n-button>
    </div>

    <section class="archive-results" :aria-busy="loading" aria-label="文章结果">
      <div v-if="loading && !records.length" class="results-loading"><LoadingState :rows="4" /></div>
      <ErrorState v-else-if="error && !usingFallback" :message="error" @retry="fetchArticles" />
      <div v-else-if="!records.length" class="archive-empty">
        <n-empty :description="page > 1 ? '这一页没有文章' : '还没有找到这篇文字'">
          <template #icon><BookOpen :size="34" stroke-width="1.2" aria-hidden="true" /></template>
          <template #extra>
            <p>试试其他关键词，或清除筛选浏览全部文章。</p>
            <n-button type="primary" ghost @click="clearFilters">浏览全部文章</n-button>
          </template>
        </n-empty>
      </div>
      <div v-else class="archive-timeline" :class="{ 'is-refreshing': loading }">
        <section v-for="group in timeline" :key="group.key" class="timeline-group" :aria-label="group.label">
          <div class="timeline-group__head">
            <span class="timeline-group__marker" aria-hidden="true"></span>
            <h2><span>{{ group.label }}</span><small>{{ group.month }}</small></h2>
            <span class="timeline-group__count">{{ group.items.length }} 篇</span>
          </div>
          <div class="timeline-group__items">
            <div v-for="(article, index) in group.items" :key="article.id" class="timeline-item">
              <time :datetime="article.publishedAt || undefined">{{ formatDate(article.publishedAt, 'short') }}</time>
              <ArticleCard :article="article" :index="(page - 1) * (articles?.pageSize || 10) + index" />
            </div>
          </div>
        </section>
      </div>
    </section>

    <nav v-if="pages > 1" class="archive-pagination" aria-label="分页">
      <n-pagination :page="page" :page-count="pages" :disabled="loading" @update:page="goPage" />
    </nav>
  </div>
</template>
