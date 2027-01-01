<script setup lang="ts">
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { computed, onMounted, onScopeDispose, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import ArticleComments from '@/components/ArticleComments.vue'
import ArticleReaderTools from '@/components/ArticleReaderTools.vue'
import ArticleToc from '@/components/ArticleToc.vue'
import ArticleActions from '@/components/ArticleActions.vue'
import ArticleCard from '@/components/ArticleCard.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import PaperSuimoArt from '@/components/PaperSuimoArt.vue'
import ReadingProgress from '@/components/ReadingProgress.vue'
import { contentApi } from '@/api/content'
import { useContent } from '@/composables/useContent'
import { readerSettings } from '@/composables/useReader'
import { formatDate } from '@/lib/format'
import { categoryTone, countWords, readingMinutesOf } from '@/lib/ink'
import type { ArticleDetail, ArticleListItem, ReactionState } from '@/types'
import { NButton, NDivider, NTag, useMessage } from 'naive-ui'
import { ArrowLeft, ArrowRight, ArrowUpRight, Clock3, Copy, Dices, Eye, Heart, MessageCircle, Share2, Star, Type } from '@lucide/vue'

const route = useRoute()
const router = useRouter()
const message = useMessage()
const { loadArticle, usingFallback } = useContent()
const article = ref<ArticleDetail | null>(null)
const related = ref<ArticleListItem[]>([])
const neighbors = ref<{ prev: ArticleListItem | null; next: ArticleListItem | null }>({ prev: null, next: null })
const loading = ref(true)
const error = ref('')
const reactions = ref<ReactionState>({ likeCount: 0, favoriteCount: 0, commentCount: 0, liked: false, favorited: false })
const copied = ref(false)
const randomBusy = ref(false)
let requestId = 0
let copyTimer: ReturnType<typeof setTimeout> | undefined
onScopeDispose(() => { requestId++; clearTimeout(copyTimer) })

const renderContent = computed(() => {
  if (!article.value) return ''
  return DOMPurify.sanitize(article.value.contentMd ? marked.parse(article.value.contentMd) as string : article.value.contentHtml || '')
})
const prefixedContent = computed(() => `${readerSettings.paperTone.value}${renderContent.value}`)
const dateLabel = computed(() => formatDate(article.value?.publishedAt, 'long'))
const tone = computed(() => categoryTone(article.value?.categoryName))

// 字数 / 预计阅读时长：md 原文优先，否则回退到 HTML 纯文本。
const plainText = computed(() => {
  const source = article.value?.contentMd || article.value?.contentHtml || ''
  if (article.value?.contentMd) return source
  return source.replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ')
})
const wordCount = computed(() => countWords(plainText.value))
const readMinutes = computed(() => {
  const serverMinutes = article.value?.readingMinutes
  const estimate = readingMinutesOf(wordCount.value, serverMinutes || 1)
  return estimate
})

const fetchArticle = async () => {
  const current = ++requestId
  loading.value = true; error.value = ''; article.value = null; related.value = []; neighbors.value = { prev: null, next: null }
  try {
    const result = await loadArticle(String(route.params.slug))
    if (current !== requestId) return
    article.value = result
    const [relatedResult, reactionResult] = await Promise.all([
      usingFallback.value ? Promise.resolve([]) : contentApi.related(result.id).catch(() => []),
      contentApi.reactions(result.id).catch(() => null),
    ])
    if (current !== requestId) return
    related.value = relatedResult || []
    reactions.value = reactionResult || { likeCount: 0, favoriteCount: 0, commentCount: 0, liked: false, favorited: false }
    void resolveNeighbors(result)
  } catch (reason) {
    if (current !== requestId) return
    error.value = reason instanceof Error ? reason.message : '文章无法打开。'
  } finally { if (current === requestId) loading.value = false }
}

/**
 * 上一篇 / 下一篇：后端未提供邻接接口时，用 related 兜底，
 * 再不行则回退到公开文章列表按发布时间定位。
 */
const resolveNeighbors = async (current: ArticleDetail) => {
  const relatedList = related.value.filter(item => item.slug && item.slug !== current.slug)
  let prev: ArticleListItem | null = null
  let next: ArticleListItem | null = null
  if (relatedList.length >= 2) {
    prev = relatedList[0]
    next = relatedList[1]
  } else {
    try {
      const page = await contentApi.articles({ pageNum: 1, pageSize: 12, orderBy: 'publishedAt' })
      const list = page.records || []
      const index = list.findIndex(item => item.slug === current.slug || String(item.id) === String(current.id))
      if (index >= 0) {
        next = list[index - 1] || relatedList[0] || null
        prev = list[index + 1] || relatedList[1] || null
      }
    } catch { /* 邻接信息失败不影响正文阅读 */ }
  }
  if (!prev && relatedList[0]) prev = relatedList[0]
  if (!next && relatedList[1]) next = relatedList[1]
  neighbors.value = { prev: prev && prev.slug !== current.slug ? prev : null, next: next && next.slug !== current.slug ? next : null }
}

const onReaction = (next: ReactionState) => { reactions.value = next }
const onCommentCount = (value: number) => { reactions.value = { ...reactions.value, commentCount: value } }

/** 分享复制：优先 navigator.share，否则写剪贴板并给出可见反馈。 */
const share = async () => {
  const url = window.location.href
  try {
    if (navigator.share) {
      await navigator.share({ title: document.title, url })
      return
    }
  } catch { /* 用户取消或被拒绝，继续走复制兜底 */ }
  try {
    await navigator.clipboard.writeText(url)
    copied.value = true
    message.success('链接已复制，可以分享给朋友了')
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => { copied.value = false }, 2000)
  } catch {
    message.error('复制失败，请从地址栏手动复制链接')
  }
}

/** 文末随机下一篇：/public/articles/random 失败时回退到 related 中的随机一篇。 */
const randomNext = async () => {
  if (randomBusy.value) return
  randomBusy.value = true
  try {
    const result = await contentApi.randomArticle().catch(() => null) as Record<string, unknown> | string | null
    const slug = typeof result === 'string' ? result : (result?.slug as string | undefined) || (result?.articleSlug as string | undefined) || ''
    if (slug && slug !== String(route.params.slug)) {
      await router.push(`/article/${encodeURIComponent(slug)}`)
      return
    }
    const pool = related.value.filter(item => item.slug !== String(route.params.slug))
    if (pool.length) {
      const pick = pool[Math.floor(Math.random() * pool.length)]
      await router.push(`/article/${encodeURIComponent(pick.slug)}`)
      return
    }
    message.info('暂时没有更多相关文章，去档案里逛逛吧。')
    await router.push('/archive')
  } finally { randomBusy.value = false }
}

watch(() => route.params.slug, fetchArticle)
onMounted(fetchArticle)
</script>

<template>
  <div v-if="article" class="article-page" :style="readerSettings.style.value" :data-paper="readerSettings.paperTone.value">
    <ReadingProgress />
    <header class="article-hero ink-tone" :data-tone="tone">
      <div class="page-width article-hero__inner">
        <RouterLink to="/archive" class="back-link"><ArrowLeft :size="15" aria-hidden="true" /> 返回档案</RouterLink>
        <span class="article-hero__index" aria-hidden="true">READ — 阅</span>
        <div class="article-hero__meta">
          <span class="article-hero__category">{{ article.categoryName || '未分类' }}</span>
          <span>{{ dateLabel }}</span>
          <span class="article-hero__stat"><Clock3 :size="13" aria-hidden="true" /> 预计 {{ readMinutes }} 分钟</span>
          <span class="article-hero__stat"><Type :size="13" aria-hidden="true" /> {{ wordCount }} 字</span>
        </div>
        <h1>{{ article.title }}</h1>
        <p v-if="article.summary" class="article-hero__summary">{{ article.summary }}</p>
        <div class="article-hero__byline">
          <span class="article-hero__author"><span class="seal seal--sm" aria-hidden="true">砚</span> {{ article.authorName || '砚知作者' }}</span>
          <span class="article-hero__stats"><Eye :size="14" aria-hidden="true" /> {{ article.viewCount || 0 }} 阅读 <span><Heart :size="14" aria-hidden="true" /> {{ reactions.likeCount }} 喜欢</span> <span><MessageCircle :size="14" aria-hidden="true" /> {{ reactions.commentCount }} 评论</span></span>
        </div>
        <div v-if="article.tags?.length" class="article-hero__tags">
          <n-tag v-for="tag in article.tags" :key="tag" size="small" :bordered="false" round>#{{ tag }}</n-tag>
        </div>
      </div>
      <span class="article-hero__seal seal" aria-hidden="true">读</span>
      <PaperSuimoArt class="paper-suimo paper-suimo--hero"></PaperSuimoArt>
    </header>

    <p v-if="usingFallback" class="page-width service-notice" role="status">这是示例文章，连接内容服务后可阅读完整正文。</p>

    <div class="page-width article-layout">
      <aside class="article-aside" aria-label="阅读工具">
        <ArticleToc :html="prefixedContent" :prefix="readerSettings.paperTone.value" />
        <ArticleReaderTools />
        <div class="aside-suimo" aria-hidden="true"><PaperSuimoArt class="paper-suimo"></PaperSuimoArt><span class="aside-suimo__slip">岁末安好</span></div>
      </aside>
      <div class="article-column">
        <article class="article-content card-press" v-html="renderContent"></article>

        <div class="article-end">
          <span class="article-end__no" aria-hidden="true">FIN — 阅毕</span>
          <div class="article-end__meta">
            <span class="article-end__tagline">— 完 —</span>
            <span class="article-end__count">{{ wordCount }} 字 · 约 {{ readMinutes }} 分钟</span>
          </div>
          <p class="article-end__note">{{ article.categoryName || '未分类' }} · 写于 {{ dateLabel }}</p>
          <div class="article-end__actions">
            <n-button secondary aria-label="分享并复制本文链接" @click="share">
              <template #icon><Copy v-if="copied" :size="16" /><Share2 v-else :size="16" /></template>{{ copied ? '已复制链接' : '分享本文' }}
            </n-button>
            <n-button secondary class="article-end__random" :loading="randomBusy" aria-label="随机读下一篇" @click="randomNext">
              <template #icon><Dices :size="16" /></template>随机下一篇
            </n-button>
          </div>
        </div>

        <nav v-if="neighbors.prev || neighbors.next" class="article-neighbors" aria-label="相邻文章">
          <RouterLink v-if="neighbors.prev" :to="`/article/${neighbors.prev.slug}`" class="neighbor-link neighbor-link--prev">
            <span class="neighbor-link__label"><ArrowLeft :size="14" aria-hidden="true" /> 上一篇</span>
            <strong>{{ neighbors.prev.title }}</strong>
          </RouterLink>
          <span v-else class="neighbor-link neighbor-link--ghost" aria-hidden="true"></span>
          <RouterLink v-if="neighbors.next" :to="`/article/${neighbors.next.slug}`" class="neighbor-link neighbor-link--next">
            <span class="neighbor-link__label">下一篇 <ArrowRight :size="14" aria-hidden="true" /></span>
            <strong>{{ neighbors.next.title }}</strong>
          </RouterLink>
        </nav>
      </div>
    </div>

    <div class="page-width article-interactions">
      <ArticleActions :article-id="article.id" :reactions="reactions" @change="onReaction" />
    </div>

    <div id="comments" class="page-width article-comments">
      <ArticleComments :article-id="article.id" @count="onCommentCount" />
    </div>

    <section v-if="related.length" class="page-width related-section">
      <n-divider title-placement="left"><span class="divider-title">延伸阅读</span></n-divider>
      <div class="related-list">
        <ArticleCard v-for="(item, index) in related" :key="item.id" :article="item" :index="index" />
      </div>
      <div class="article-prev-next">
        <RouterLink to="/archive" class="btn-outline-link magnet"><ArrowLeft :size="15" aria-hidden="true" /> 回到文章档案</RouterLink>
        <RouterLink to="/archive" class="btn-quiet-link ink-link">继续阅读 <ArrowUpRight :size="15" aria-hidden="true" /></RouterLink>
      </div>
    </section>
  </div>
  <div v-else-if="loading" class="page-width article-loading"><LoadingState :rows="5" /></div>
  <div v-else class="page-width article-loading"><ErrorState :message="error" @retry="fetchArticle" /></div>
</template>
