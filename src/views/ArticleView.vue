<script setup lang="ts">
import { ArrowLeft, ArrowUpRight, Clock3, Eye, Share2 } from 'lucide-vue-next'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import PondScene from '@/components/PondScene.vue'
import ArticleCard from '@/components/ArticleCard.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import ReadingProgress from '@/components/ReadingProgress.vue'
import { contentApi } from '@/api/content'
import { useContent } from '@/composables/useContent'
import type { ArticleDetail, ArticleListItem } from '@/types'

const route = useRoute()
const { loadArticle } = useContent()
const article = ref<ArticleDetail | null>(null)
const related = ref<ArticleListItem[]>([])
const loading = ref(true)
const error = ref('')
const copied = ref(false)

const renderContent = computed(() => {
  if (!article.value) return ''
  const source = article.value.contentMd || article.value.contentHtml || ''
  return DOMPurify.sanitize(marked.parse(source) as string)
})
const dateLabel = computed(() => article.value?.publishedAt ? new Intl.DateTimeFormat('zh-CN', { dateStyle: 'long' }).format(new Date(article.value.publishedAt.replace(' ', 'T'))) : '未标记日期')

const fetchArticle = async () => {
  loading.value = true; error.value = ''; article.value = null
  try {
    article.value = await loadArticle(String(route.params.slug))
    if (article.value?.id) related.value = await contentApi.related(article.value.id).catch(() => [])
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : '文章无法打开。'
  } finally { loading.value = false }
}
const share = async () => {
  if (!article.value) return
  try {
    await navigator.clipboard.writeText(window.location.href)
    copied.value = true
    window.setTimeout(() => { copied.value = false }, 1800)
  } catch { copied.value = false }
}
watch(() => route.params.slug, fetchArticle)
onMounted(fetchArticle)
</script>

<template>
  <div v-if="article" class="article-page">
    <ReadingProgress />
    <header class="article-hero">
      <div class="article-hero__field"><PondScene /></div>
      <div class="page-width article-hero__inner">
        <RouterLink to="/archive" class="back-link"><ArrowLeft :size="15" /> 返回档案</RouterLink>
        <div class="article-hero__meta"><span>{{ article.categoryName || '未分类' }}</span><span>{{ dateLabel }}</span><span>{{ article.readingMinutes || 1 }} MIN READ</span></div>
        <h1>{{ article.title }}</h1>
        <p>{{ article.summary }}</p>
        <div class="article-hero__byline"><span>BY {{ article.authorName || '砚知作者' }}</span><span class="article-hero__stats"><Eye :size="14" /> {{ article.viewCount || 0 }} <Clock3 :size="14" /> {{ article.readingMinutes || 1 }} min</span><button type="button" class="share-button" :aria-label="copied ? '已复制链接' : '分享文章'" @click="share"><Share2 :size="15" /> {{ copied ? '已复制' : '分享' }}</button></div>
      </div>
    </header>
    <main class="page-width article-layout">
      <aside class="article-aside"><span>INDEX</span><span>01</span><span>—</span><span>READ SLOWLY</span></aside>
      <article class="article-content" v-html="renderContent"></article>
    </main>
    <section v-if="related.length" class="page-width related-section"><div class="section-heading section-heading--compact"><h2>继续沿着这条线</h2><span class="section-heading__note">RELATED SIGNALS</span></div><div class="related-list"><ArticleCard v-for="(item, index) in related" :key="item.id" :article="item" :index="index" /></div></section>
  </div>
  <div v-else-if="loading" class="page-width article-loading"><LoadingState /></div>
  <div v-else class="page-width article-loading"><ErrorState :message="error" @retry="fetchArticle" /></div>
</template>
