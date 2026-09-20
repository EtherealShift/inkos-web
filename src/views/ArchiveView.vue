<script setup lang="ts">
import { ArrowLeft, ArrowRight, X, RefreshCw, BookOpen } from 'lucide-vue-next'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SearchField from '@/components/SearchField.vue'
import ArticleCard from '@/components/ArticleCard.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import { useContent } from '@/composables/useContent'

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
const filtered = computed(() => !!(value('keyword') || activeCategory.value || activeTag.value))
const flatCategories = computed(() => {
  const flatten = (items: typeof categories.value): typeof categories.value => items.flatMap(item => [item, ...flatten(item.children || [])])
  return flatten(categories.value)
})
const fetchArticles = () => loadArticles(query.value)
const navigate = (changes: Record<string, string | number | undefined>) => router.push({ query: { ...route.query, pageNum: undefined, ...changes } })
const search = () => {
  const next = keyword.value.trim()
  if (next === value('keyword') && page.value === 1) return fetchArticles()
  return navigate({ keyword: next || undefined })
}
const clearFilters = () => { keyword.value = ''; return router.push({ query: orderBy.value === 'viewCount' ? { orderBy: 'viewCount' } : {} }) }
watch(() => route.query, () => { keyword.value = value('keyword'); fetchArticles() }, { immediate: true })
onMounted(loadTaxonomy)
</script>

<template>
  <div class="page-width archive-page">
    <header class="archive-header">
      <div><h1>文章<em>档案。</em></h1><span class="archive-caption">把想读的，留在眼前。</span></div>
      <p>所有公开文章都从这里进入。搜索、筛选，然后给自己一段不被打断的时间。</p>
    </header>
    <section class="archive-controls" aria-label="文章筛选">
      <div class="archive-toolbar">
        <form class="archive-search" role="search" @submit.prevent="search">
          <SearchField v-model="keyword" @clear="navigate({ keyword: undefined })" />
          <button class="button button--solid" type="submit">搜索</button>
        </form>
        <label class="sort-field">排序<select :value="orderBy" @change="navigate({ orderBy: ($event.target as HTMLSelectElement).value })"><option value="publishedAt">最新发布</option><option value="viewCount">最多阅读</option></select></label>
      </div>
      <div class="filter-group"><span>分类</span><div class="filter-line">
        <button type="button" :class="['filter-chip', { active: !activeCategory }]" :aria-pressed="!activeCategory" @click="navigate({ categoryId: undefined })">全部分类</button>
        <button v-for="category in flatCategories" :key="category.id" type="button" :class="['filter-chip', { active: activeCategory === String(category.id) }]" :aria-pressed="activeCategory === String(category.id)" @click="navigate({ categoryId: String(category.id) })">{{ category.name }}</button>
      </div></div>
      <div v-if="tags.length" class="filter-group"><span>标签</span><div class="filter-line">
        <button type="button" :class="['filter-chip filter-chip--tag', { active: !activeTag }]" :aria-pressed="!activeTag" @click="navigate({ tagId: undefined })">全部标签</button>
        <button v-for="tag in tags" :key="tag.id" type="button" :class="['filter-chip filter-chip--tag', { active: activeTag === String(tag.id) }]" :aria-pressed="activeTag === String(tag.id)" @click="navigate({ tagId: activeTag === String(tag.id) ? undefined : String(tag.id) })">#{{ tag.name }}</button>
      </div></div>
    </section>
    <div class="archive-summary" aria-live="polite"><span>{{ loading ? '正在查找文章…' : `找到 ${articles?.total || 0} 篇文章` }}</span><button v-if="filtered" type="button" class="text-button" @click="clearFilters"><X :size="14" /> 清除筛选</button></div>
    <div v-if="usingFallback && !loading" class="service-notice" role="status"><span>内容服务暂不可用，以下为示例文章。</span><button type="button" class="text-button" @click="fetchArticles"><RefreshCw :size="14" /> 重新连接</button></div>
    <section class="archive-results" :aria-busy="loading" aria-label="文章结果">
      <div v-if="loading" class="results-loading" role="status"><LoadingState /></div>
      <ErrorState v-if="!loading && error && !usingFallback" :message="error" @retry="fetchArticles" />
      <div v-else-if="!loading && !records.length" class="archive-empty"><BookOpen :size="32" aria-hidden="true" /><h2>{{ page > 1 ? '这一页没有文章' : '还没有找到这篇文字' }}</h2><p>试试其他关键词，或清除筛选浏览全部文章。</p><button type="button" class="button button--outline" @click="clearFilters">浏览全部文章</button></div>
      <TransitionGroup v-else appear name="results" tag="div" class="archive-list" :class="{ 'is-refreshing': loading }"><ArticleCard v-for="(article, index) in records" :key="article.id" :article="article" :index="(page - 1) * (articles?.pageSize || 10) + index" /></TransitionGroup>
    </section>
    <nav v-if="pages > 1 || page > 1" class="pagination" aria-label="分页">
      <button type="button" :disabled="loading || page <= 1" aria-label="上一页" @click="navigate({ pageNum: page - 1 })"><ArrowLeft :size="16" /></button>
      <span>第 {{ page }} 页 / 共 {{ pages }} 页</span>
      <button type="button" :disabled="loading || page >= pages" aria-label="下一页" @click="navigate({ pageNum: page + 1 })"><ArrowRight :size="16" /></button>
    </nav>
  </div>
</template>
