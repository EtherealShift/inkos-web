<script setup lang="ts">
import { ArrowLeft, ArrowUpRight, Clock3, Eye, Share2 } from 'lucide-vue-next'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { computed, onMounted, onScopeDispose, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import ArticleCard from '@/components/ArticleCard.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import ReadingProgress from '@/components/ReadingProgress.vue'
import { contentApi } from '@/api/content'
import { useContent } from '@/composables/useContent'
import type { ArticleDetail, ArticleListItem } from '@/types'

const route = useRoute()
const { loadArticle, usingFallback } = useContent()
const article = ref<ArticleDetail | null>(null)
const related = ref<ArticleListItem[]>([])
const loading = ref(true)
const error = ref('')
const copied = ref(false)
const shareError = ref('')
let requestId = 0
let copyTimer: ReturnType<typeof setTimeout> | undefined
onScopeDispose(() => { requestId++; clearTimeout(copyTimer) })

const renderContent = computed(() => {
  if (!article.value) return ''
  return DOMPurify.sanitize(article.value.contentMd ? marked.parse(article.value.contentMd) as string : article.value.contentHtml || '')
})
const dateLabel = computed(() => article.value?.publishedAt ? new Intl.DateTimeFormat('zh-CN', { dateStyle: 'long' }).format(new Date(article.value.publishedAt.replace(' ', 'T'))) : '未标记日期')

const fetchArticle = async () => {
  const current = ++requestId
  loading.value = true; error.value = ''; article.value = null; related.value = []; copied.value = false; shareError.value = ''
  try {
    const result = await loadArticle(String(route.params.slug))
    if (current !== requestId) return
    article.value = result
    const relatedResult = usingFallback.value ? [] : await contentApi.related(result.id).catch(() => [])
    if (current === requestId) related.value = relatedResult
  } catch (reason) {
    if (current !== requestId) return
    error.value = reason instanceof Error ? reason.message : '文章无法打开。'
  } finally { if (current === requestId) loading.value = false }
}
const share = async () => {
  if (!article.value) return
  try {
    shareError.value = ''
    await navigator.clipboard.writeText(window.location.href)
    copied.value = true
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => { copied.value = false }, 1800)
  } catch { copied.value = false; shareError.value = '复制失败，请从浏览器地址栏复制链接。' }
}
watch(() => route.params.slug, fetchArticle)
onMounted(fetchArticle)
</script>

<template>
  <div v-if="article" class="article-page">
    <ReadingProgress />
    <header class="article-hero">

      <div class="page-width article-hero__inner">
        <RouterLink to="/archive" class="back-link"><ArrowLeft :size="15" /> 返回档案</RouterLink>
        <div class="article-hero__meta"><span>{{ article.categoryName || '未分类' }}</span><span>{{ dateLabel }}</span><span>{{ article.readingMinutes || 1 }} MIN READ</span></div>
        <h1>{{ article.title }}</h1>
        <p>{{ article.summary }}</p>
        <div class="article-hero__byline"><span>BY {{ article.authorName || '砚知作者' }}</span><span class="article-hero__stats"><Eye :size="14" /> {{ article.viewCount || 0 }} <Clock3 :size="14" /> {{ article.readingMinutes || 1 }} min</span><button type="button" class="share-button" :aria-label="copied ? '已复制链接' : '分享文章'" @click="share"><Share2 :size="15" /> {{ copied ? '已复制' : '分享' }}</button></div>
      </div>
    </header>
    <p v-if="usingFallback" class="page-width service-notice" role="status">这是示例文章，连接内容服务后可阅读完整正文。</p>
    <p v-if="shareError" class="page-width form-error" role="status">{{ shareError }}</p>
    <div class="page-width article-layout">
      <aside class="article-aside"><span>慢慢读</span><span>{{ article.readingMinutes || 1 }} 分钟</span><RouterLink to="/archive">文章档案</RouterLink></aside>
      <article class="article-content" v-html="renderContent"></article>
    </div>
    <section v-if="related.length" class="page-width related-section"><div class="section-heading section-heading--compact"><h2>继续沿着这条线</h2><span class="section-heading__note">延伸阅读</span></div><div class="related-list"><ArticleCard v-for="(item, index) in related" :key="item.id" :article="item" :index="index" /></div></section>
  </div>
  <div v-else-if="loading" class="page-width article-loading"><LoadingState /></div>
  <div v-else class="page-width article-loading"><ErrorState :message="error" @retry="fetchArticle" /></div>
</template>
