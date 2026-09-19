<script setup lang="ts">
import { ArrowLeft, ArrowRight, Search, SlidersHorizontal } from 'lucide-vue-next'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ArticleCard from '@/components/ArticleCard.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import { useContent } from '@/composables/useContent'

const route = useRoute()
const router = useRouter()
const { articles, categories, tags, loading, error, usingFallback, loadArticles, loadTaxonomy } = useContent()
const keyword = ref(String(route.query.keyword || ''))
const activeCategory = ref(String(route.query.categoryId || ''))
const activeTag = ref(String(route.query.tagId || ''))
const page = ref(Number(route.query.pageNum || 1))

const query = computed(() => ({ keyword: keyword.value, categoryId: activeCategory.value || undefined, tagId: activeTag.value || undefined, pageNum: page.value }))
const records = computed(() => articles.value?.records || [])
const pages = computed(() => articles.value?.pages || 1)

const fetchArticles = async () => {
  await loadArticles(query.value)
  await router.replace({ query: { keyword: keyword.value || undefined, categoryId: activeCategory.value || undefined, tagId: activeTag.value || undefined, pageNum: page.value > 1 ? page.value : undefined } })
}
const clearFilters = () => { keyword.value = ''; activeCategory.value = ''; activeTag.value = ''; page.value = 1; fetchArticles() }
const changePage = (next: number) => { page.value = Math.max(1, Math.min(pages.value, next)); fetchArticles() }
watch(() => route.query, () => { keyword.value = String(route.query.keyword || ''); activeCategory.value = String(route.query.categoryId || ''); activeTag.value = String(route.query.tagId || '') })
onMounted(() => Promise.all([fetchArticles(), loadTaxonomy()]))
</script>

<template>
  <div class="page-width archive-page">
    <header class="archive-header">
      <div><span class="section-kicker"><SlidersHorizontal :size="12" /> ARCHIVE INDEX</span><h1>文章<br /><em>档案。</em></h1></div>
      <p>所有公开文章都从这里进入。搜索、筛选，然后给自己一段不被打断的时间。</p>
    </header>

    <section class="archive-controls" aria-label="文章筛选">
      <label class="search-field"><Search :size="17" /><input v-model="keyword" type="search" placeholder="搜索标题或摘要" @keyup.enter="page = 1; fetchArticles()" /><button v-if="keyword" type="button" aria-label="清除搜索" @click="keyword = ''; fetchArticles()">×</button></label>
      <div class="filter-line">
        <button type="button" :class="['filter-chip', { active: !activeCategory && !activeTag }]" @click="clearFilters">全部</button>
        <button v-for="category in categories" :key="category.id" type="button" :class="['filter-chip', { active: activeCategory === String(category.id) }]" @click="activeCategory = String(category.id); activeTag = ''; page = 1; fetchArticles()">{{ category.name }} <small>{{ category.articleCount || 0 }}</small></button>
        <button v-for="tag in tags.slice(0, 6)" :key="tag.id" type="button" :class="['filter-chip filter-chip--tag', { active: activeTag === String(tag.id) }]" @click="activeTag = String(tag.id); activeCategory = ''; page = 1; fetchArticles()">#{{ tag.name }}</button>
      </div>
    </section>

    <div class="archive-summary"><span>{{ articles?.total || 0 }} 篇文章</span><span v-if="usingFallback">离线预览</span></div>
    <LoadingState v-if="loading" />
    <ErrorState v-else-if="!records.length && error" :message="error" @retry="fetchArticles" />
    <div v-else class="archive-list"><ArticleCard v-for="(article, index) in records" :key="article.id" :article="article" :index="index" /></div>

    <nav v-if="pages > 1" class="pagination" aria-label="分页">
      <button type="button" :disabled="page <= 1" aria-label="上一页" @click="changePage(page - 1)"><ArrowLeft :size="16" /></button>
      <span>{{ String(page).padStart(2, '0') }} / {{ String(pages).padStart(2, '0') }}</span>
      <button type="button" :disabled="page >= pages" aria-label="下一页" @click="changePage(page + 1)"><ArrowRight :size="16" /></button>
    </nav>
  </div>
</template>
